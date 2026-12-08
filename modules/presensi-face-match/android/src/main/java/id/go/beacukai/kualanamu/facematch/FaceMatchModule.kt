package id.go.beacukai.kualanamu.facematch

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PointF
import androidx.exifinterface.media.ExifInterface
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetector
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.google.mlkit.vision.face.FaceLandmark
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import org.tensorflow.lite.Interpreter
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.cos
import kotlin.math.sqrt

class FaceMatchModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PresensiFaceMatch")

    AsyncFunction("compare") Coroutine { reference: ByteArray, selfie: ByteArray ->
      val context = checkNotNull(appContext.reactContext)
      withContext(Dispatchers.Default) { compareFaces(context, reference, selfie) }
    }
  }
}

private const val FACE_SIZE = 112
private const val EMBEDDING_SIZE = 128
private const val MODEL_ASSET = "ppnpn-mobile-facenet.tflite"
private val matchThreshold = cos(Math.toRadians(74.18)) // Qualcomm's MobileFaceNet validation threshold.

private val landmarkTypes = intArrayOf(
  FaceLandmark.RIGHT_EYE, FaceLandmark.LEFT_EYE, FaceLandmark.NOSE_BASE,
  FaceLandmark.MOUTH_RIGHT, FaceLandmark.MOUTH_LEFT,
)
private val alignedLandmarks = listOf(
  PointF(38.2946f, 51.6963f), PointF(73.5318f, 51.5014f), PointF(56.0252f, 71.7366f),
  PointF(41.5493f, 92.3655f), PointF(70.7299f, 92.2041f),
)

private suspend fun compareFaces(context: Context, reference: ByteArray, selfie: ByteArray): String {
  val options = FaceDetectorOptions.Builder()
    .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE)
    .setLandmarkMode(FaceDetectorOptions.LANDMARK_MODE_ALL)
    .build()
  val detector = FaceDetection.getClient(options)
  val (referenceInput, selfieInput) = try {
    val sample = alignedInput(detector, selfie) ?: return "invalid_photo"
    val enrolled = alignedInput(detector, reference) ?: return "invalid_reference"
    enrolled to sample
  } finally {
    detector.close()
  }
  val modelBytes = context.assets.open(MODEL_ASSET).use { it.readBytes() }
  val modelBuffer = ByteBuffer.allocateDirect(modelBytes.size).order(ByteOrder.nativeOrder())
  modelBuffer.put(modelBytes).rewind()
  val embeddings = Array(2) { FloatArray(EMBEDDING_SIZE) }
  Interpreter(modelBuffer, Interpreter.Options().setNumThreads(2)).use { model ->
    model.runForMultipleInputsOutputs(
      arrayOf(tensorBuffer(referenceInput), tensorBuffer(selfieInput)),
      mapOf<Int, Any>(0 to embeddings),
    )
  }
  val similarity = cosineSimilarity(embeddings[0], embeddings[1])
  return if (similarity >= matchThreshold) "match" else "mismatch"
}

private fun tensorBuffer(values: FloatArray): ByteBuffer =
  ByteBuffer.allocateDirect(values.size * Float.SIZE_BYTES).order(ByteOrder.nativeOrder()).apply {
    asFloatBuffer().put(values)
  }

private suspend fun alignedInput(detector: FaceDetector, photo: ByteArray): FloatArray? {
  val bitmap = decodePhoto(photo) ?: return null
  val face = detector.process(InputImage.fromBitmap(bitmap, 0)).await().singleOrNull() ?: return null
  if (face.boundingBox.width() < 100 || face.boundingBox.height() < 100) return null
  val points = landmarkTypes.map { face.getLandmark(it)?.position ?: return null }
  val transform = alignmentTransform(points) ?: return null
  val crop = Bitmap.createBitmap(FACE_SIZE, FACE_SIZE, Bitmap.Config.ARGB_8888)
  try {
    Canvas(crop).drawBitmap(bitmap, transform, Paint(Paint.FILTER_BITMAP_FLAG))
    val pixelCount = FACE_SIZE * FACE_SIZE
    val pixels = IntArray(pixelCount)
    crop.getPixels(pixels, 0, FACE_SIZE, 0, 0, FACE_SIZE, FACE_SIZE)
    // The bundled model takes planar RGB float32 values in [0, 1].
    return FloatArray(pixelCount * 3).also { input ->
      pixels.forEachIndexed { index, pixel ->
        input[index] = (pixel shr 16 and 0xff) / 255f
        input[pixelCount + index] = (pixel shr 8 and 0xff) / 255f
        input[2 * pixelCount + index] = (pixel and 0xff) / 255f
      }
    }
  } finally {
    crop.recycle()
  }
}

private fun decodePhoto(photo: ByteArray): Bitmap? {
  if (photo.isEmpty()) return null
  val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
  BitmapFactory.decodeByteArray(photo, 0, photo.size, options)
  val edge = maxOf(options.outWidth, options.outHeight)
  if (options.outWidth <= 0 || options.outHeight <= 0) return null
  options.inJustDecodeBounds = false
  options.inSampleSize = 1
  while (edge / options.inSampleSize > 1600) options.inSampleSize *= 2
  val bitmap = BitmapFactory.decodeByteArray(photo, 0, photo.size, options) ?: return null
  val exif = photo.inputStream().use { ExifInterface(it) }
  if (exif.rotationDegrees == 0 && !exif.isFlipped) return bitmap
  val orientation = Matrix().apply {
    if (exif.isFlipped) postScale(-1f, 1f)
    postRotate(exif.rotationDegrees.toFloat())
  }
  return Bitmap.createBitmap(bitmap, 0, 0, bitmap.width, bitmap.height, orientation, true)
}

// Fit one uniform scale and rotation to all five landmarks.
private fun alignmentTransform(points: List<PointF>): Matrix? {
  val fromX = points.sumOf { it.x.toDouble() } / points.size
  val fromY = points.sumOf { it.y.toDouble() } / points.size
  val toX = alignedLandmarks.sumOf { it.x.toDouble() } / points.size
  val toY = alignedLandmarks.sumOf { it.y.toDouble() } / points.size
  var squaredDistance = 0.0
  var dot = 0.0
  var cross = 0.0
  points.forEachIndexed { index, point ->
    val x = point.x - fromX
    val y = point.y - fromY
    val targetX = alignedLandmarks[index].x - toX
    val targetY = alignedLandmarks[index].y - toY
    squaredDistance += x * x + y * y
    dot += x * targetX + y * targetY
    cross += x * targetY - y * targetX
  }
  if (squaredDistance <= 0 || !squaredDistance.isFinite()) return null
  val a = dot / squaredDistance
  val b = cross / squaredDistance
  return Matrix().apply {
    setValues(floatArrayOf(
      a.toFloat(), -b.toFloat(), (toX - a * fromX + b * fromY).toFloat(),
      b.toFloat(), a.toFloat(), (toY - b * fromX - a * fromY).toFloat(),
      0f, 0f, 1f,
    ))
  }
}

private fun cosineSimilarity(reference: FloatArray, selfie: FloatArray): Double {
  var dot = 0.0
  var firstNorm = 0.0
  var secondNorm = 0.0
  repeat(EMBEDDING_SIZE) { index ->
    val first = reference[index].toDouble()
    val second = selfie[index].toDouble()
    dot += first * second
    firstNorm += first * first
    secondNorm += second * second
  }
  val similarity = dot / sqrt(firstNorm * secondNorm)
  check(similarity.isFinite())
  return similarity
}
