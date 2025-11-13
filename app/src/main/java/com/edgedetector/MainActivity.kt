package com.edgedetector

import android.Manifest
import android.content.pm.PackageManager
import android.graphics.SurfaceTexture
import android.hardware.camera2.*
import android.opengl.GLSurfaceView
import android.os.Bundle
import android.os.Handler
import android.os.HandlerThread
import android.view.Surface
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.edgedetector.renderer.EdgeDetectorRenderer
import java.util.concurrent.Semaphore

class MainActivity : AppCompatActivity() {
    
    private lateinit var glSurfaceView: GLSurfaceView
    private lateinit var renderer: EdgeDetectorRenderer
    private lateinit var toggleButton: Button
    private lateinit var fpsText: TextView
    
    private var cameraDevice: CameraDevice? = null
    private var cameraCaptureSession: CameraCaptureSession? = null
    private var backgroundHandler: Handler? = null
    private var backgroundThread: HandlerThread? = null
    private val cameraOpenCloseLock = Semaphore(1)
    
    private var edgeDetectionEnabled = true
    private var frameCount = 0
    private var lastFpsTime = System.currentTimeMillis()
    
    companion object {
        private const val REQUEST_CAMERA_PERMISSION = 1
        private const val CAMERA_ID = "0"
        
        init {
            System.loadLibrary("edge_detector")
        }
    }
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        
        glSurfaceView = findViewById(R.id.glSurfaceView)
        toggleButton = findViewById(R.id.toggleButton)
        fpsText = findViewById(R.id.fpsText)
        
        setupGLSurfaceView()
        setupControls()
        
        if (hasCameraPermission()) {
            startBackgroundThread()
            renderer.startCamera()
        } else {
            requestCameraPermission()
        }
    }
    
    private fun setupGLSurfaceView() {
        glSurfaceView.setEGLContextClientVersion(2)
        renderer = EdgeDetectorRenderer(this, glSurfaceView) { processedData ->
            updateFPS()
        }
        glSurfaceView.setRenderer(renderer)
        glSurfaceView.renderMode = GLSurfaceView.RENDERMODE_WHEN_DIRTY
    }
    
    private fun setupControls() {
        toggleButton.setOnClickListener {
            edgeDetectionEnabled = !edgeDetectionEnabled
            renderer.setEdgeDetectionEnabled(edgeDetectionEnabled)
            toggleButton.text = if (edgeDetectionEnabled) {
                "Disable Edge Detection"
            } else {
                "Enable Edge Detection"
            }
        }
    }
    
    private fun updateFPS() {
        frameCount++
        val currentTime = System.currentTimeMillis()
        val elapsedTime = currentTime - lastFpsTime
        
        if (elapsedTime >= 1000) {
            val fps = (frameCount * 1000.0 / elapsedTime).toInt()
            runOnUiThread {
                fpsText.text = "FPS: $fps"
            }
            frameCount = 0
            lastFpsTime = currentTime
        }
    }
    
    private fun hasCameraPermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.CAMERA
        ) == PackageManager.PERMISSION_GRANTED
    }
    
    private fun requestCameraPermission() {
        ActivityCompat.requestPermissions(
            this,
            arrayOf(Manifest.permission.CAMERA),
            REQUEST_CAMERA_PERMISSION
        )
    }
    
    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQUEST_CAMERA_PERMISSION) {
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                startBackgroundThread()
                renderer.startCamera()
            } else {
                Toast.makeText(this, R.string.permission_required, Toast.LENGTH_LONG).show()
                finish()
            }
        }
    }
    
    private fun startBackgroundThread() {
        backgroundThread = HandlerThread("CameraBackground").also { it.start() }
        backgroundHandler = Handler(backgroundThread!!.looper)
    }
    
    private fun stopBackgroundThread() {
        backgroundThread?.quitSafely()
        try {
            backgroundThread?.join()
            backgroundThread = null
            backgroundHandler = null
        } catch (e: InterruptedException) {
            e.printStackTrace()
        }
    }
    
    override fun onResume() {
        super.onResume()
        startBackgroundThread()
        if (glSurfaceView != null) {
            glSurfaceView.onResume()
        }
    }
    
    override fun onPause() {
        glSurfaceView?.onPause()
        stopBackgroundThread()
        super.onPause()
    }
    
    override fun onDestroy() {
        renderer.release()
        super.onDestroy()
    }
}
