# Edge Detector - Architecture Deep Dive

## System Architecture

### High-Level Overview

The Edge Detector application is a multi-layered system that bridges Android Java/Kotlin, native C++, and web technologies to perform real-time computer vision processing.

```
┌─────────────────────────────────────────┐
│         Android Application             │
│  ┌───────────────────────────────────┐  │
│  │  MainActivity.kt                   │  │
│  │  - Camera permissions              │  │
│  │  - UI controls                     │  │
│  │  - FPS counter                     │  │
│  └─────────────┬──────────────────────┘  │
│                │                          │
│  ┌─────────────▼──────────────────────┐  │
│  │  GLSurfaceView + Renderer          │  │
│  │  - OpenGL ES 2.0 context           │  │
│  │  - Texture management              │  │
│  │  - Frame buffer operations         │  │
│  └─────────────┬──────────────────────┘  │
└────────────────┼──────────────────────────┘
                 │
                 │ JNI Bridge
                 │
┌────────────────▼──────────────────────────┐
│         Native C++ Layer (NDK)            │
│  ┌───────────────────────────────────┐    │
│  │  JNI Bridge (jni_bridge.cpp)      │    │
│  │  - Data marshalling                │    │
│  │  - Error handling                  │    │
│  │  - Memory management               │    │
│  └─────────────┬──────────────────────┘   │
│                │                           │
│  ┌─────────────▼──────────────────────┐   │
│  │  EdgeDetector (edge_detector.cpp)  │   │
│  │  - OpenCV integration              │   │
│  │  - Canny edge detection            │   │
│  │  - Gaussian blur                   │   │
│  │  - Image format conversion         │   │
│  └────────────────────────────────────┘   │
└───────────────────────────────────────────┘

┌───────────────────────────────────────────┐
│         Web Layer (TypeScript)            │
│  ┌───────────────────────────────────┐    │
│  │  Express Server (server.js)        │    │
│  │  - HTTP endpoints                  │    │
│  │  - Static file serving             │    │
│  └───────────────────────────────────┘    │
│  ┌───────────────────────────────────┐    │
│  │  Frontend (app.ts)                 │    │
│  │  - Canvas rendering                │    │
│  │  - Statistics display              │    │
│  │  - Demo frame generation           │    │
│  └───────────────────────────────────┘    │
└───────────────────────────────────────────┘
```

## Data Flow

### Frame Processing Pipeline

1. **Camera Capture**
   ```
   Camera2 API → ImageReader → RGBA Buffer
   ```
   - Camera2 API configured for continuous preview
   - Target: SurfaceTexture bound to OpenGL texture
   - Format: RGBA_8888
   - Resolution: 640x480

2. **OpenGL Texture Binding**
   ```
   SurfaceTexture → GL_TEXTURE_EXTERNAL_OES → Shader
   ```
   - External texture updated on each frame
   - Transform matrix handles camera orientation
   - Rendered to framebuffer

3. **Pixel Extraction**
   ```
   glReadPixels() → ByteBuffer → byte[]
   ```
   - Read pixels from current framebuffer
   - Convert DirectByteBuffer to byte array
   - Prepare for JNI transfer

4. **JNI Transfer**
   ```
   Java byte[] → JNI → C++ uint8_t*
   ```
   - GetByteArrayElements for direct access
   - No unnecessary copying
   - Released after processing

5. **OpenCV Processing**
   ```
   RGBA → Grayscale → Gaussian Blur → Canny Edges → RGBA
   ```
   - Color space conversion: cv::COLOR_RGBA2GRAY
   - Gaussian kernel: 5x5, σ=1.5
   - Canny thresholds: 50 (low), 150 (high)
   - Convert back: cv::COLOR_GRAY2RGBA

6. **Return Path**
   ```
   C++ std::vector → JNI → Java byte[] → Texture Update
   ```
   - Create new jbyteArray
   - Set region from processed data
   - Return to Java layer

## Component Details

### MainActivity.kt

**Responsibilities:**
- Application lifecycle management
- Permission handling (runtime camera permission)
- UI setup and event handling
- FPS calculation and display

**Key Methods:**
- `onCreate()`: Initialize UI and request permissions
- `setupGLSurfaceView()`: Configure OpenGL context
- `setupControls()`: Wire up button listeners
- `updateFPS()`: Calculate and display frame rate

### EdgeDetectorRenderer.kt

**Responsibilities:**
- OpenGL ES context management
- Camera2 API integration
- Frame capture and processing coordination
- Shader program compilation and execution

**Key Methods:**
- `onSurfaceCreated()`: Initialize OpenGL resources
- `onDrawFrame()`: Render each frame
- `onFrameAvailable()`: Handle new camera frames
- `processFrame()`: Extract pixels and call native code
- `startCamera()`: Open camera and create capture session

**OpenGL Resources:**
- Vertex shader: Pass-through transformation
- Fragment shader: External OES texture sampling
- Vertex buffer: Full-screen quad (-1 to 1)
- Texture coordinates: Standard UV mapping

### edge_detector.cpp

**Responsibilities:**
- Core image processing logic
- OpenCV algorithm implementation
- Performance optimization

**Key Methods:**
- `processFrame()`: Main entry point
- `detectEdges()`: Canny edge detection
- `applyGaussianBlur()`: Noise reduction

**OpenCV Pipeline:**
```cpp
cv::Mat rgba(height, width, CV_8UC4, inputData);
cv::Mat gray, edges;

cv::cvtColor(rgba, gray, cv::COLOR_RGBA2GRAY);
cv::GaussianBlur(gray, gray, cv::Size(5, 5), 1.5);
cv::Canny(gray, edges, 50, 150);
cv::cvtColor(edges, result, cv::COLOR_GRAY2RGBA);
```

### jni_bridge.cpp

**Responsibilities:**
- Java ↔ C++ interface
- Data type conversion
- Memory management
- Error handling

**JNI Methods:**
- `nativeInit()`: Initialize native detector
- `nativeProcessFrame()`: Process a single frame
- `nativeRelease()`: Clean up resources

**Error Handling:**
- Null pointer checks
- Memory allocation verification
- Exception catching and logging

### app.ts (Web Viewer)

**Responsibilities:**
- Frame visualization
- Statistics display
- User interaction
- Demo data generation

**Key Classes:**
- `EdgeDetectorViewer`: Main controller
  - Canvas management
  - Event handling
  - Statistics updates
  - Demo frame generation

## Build System

### Android Build (Gradle + CMake)

```
build.gradle
├── Android SDK configuration
├── NDK configuration
└── CMake external build

CMakeLists.txt
├── OpenCV library linking
├── Source file compilation
└── Shared library output (libedge_detector.so)
```

### Web Build (TypeScript + npm)

```
package.json
├── TypeScript compilation
├── Express server
└── Static file serving

tsconfig.json
├── ES2020 target
├── No module system (browser compatibility)
└── Source maps
```

## Performance Considerations

### Android

1. **Memory Management**
   - Reuse buffers instead of allocating per frame
   - Use DirectByteBuffer for JNI transfers
   - Release JNI references promptly

2. **Threading**
   - Camera operations on background thread
   - OpenGL rendering on render thread
   - JNI processing on render thread (synchronous)

3. **Optimization Targets**
   - Frame rate: 15+ FPS
   - Processing latency: <50ms
   - Memory usage: <100MB

### Native C++

1. **OpenCV Optimization**
   - Use appropriate data types (CV_8UC1 for grayscale)
   - Minimize color space conversions
   - Optimal Canny threshold values

2. **Memory Efficiency**
   - In-place operations where possible
   - Avoid unnecessary copies
   - Smart pointer usage for RAII

## Security Considerations

1. **Permissions**
   - Runtime camera permission required
   - No sensitive data storage

2. **Memory Safety**
   - Bounds checking in JNI
   - Exception handling
   - No buffer overflows

3. **Resource Cleanup**
   - Proper lifecycle management
   - Camera release on pause/stop
   - OpenGL resource deletion

## Testing Strategy

### Unit Testing
- Native C++ logic (edge detection algorithms)
- JNI bridge (data conversion)

### Integration Testing
- Camera to OpenGL pipeline
- OpenGL to JNI pipeline
- End-to-end frame processing

### Performance Testing
- Frame rate measurement
- Memory profiling
- Battery usage

## Future Enhancements

1. **Algorithm Improvements**
   - Adaptive Canny thresholds
   - Multi-scale edge detection
   - Real-time parameter adjustment

2. **Performance Optimizations**
   - GPU-accelerated filtering (GLSL shaders)
   - Vulkan API instead of OpenGL ES
   - ARM NEON intrinsics

3. **Feature Additions**
   - Multiple detection algorithms
   - Video recording
   - Real-time streaming to web viewer

## References

- [Android Camera2 API](https://developer.android.com/reference/android/hardware/camera2/package-summary)
- [OpenGL ES 2.0 Specification](https://www.khronos.org/opengles/2_X/)
- [OpenCV Documentation](https://docs.opencv.org/4.x/)
- [JNI Best Practices](https://developer.android.com/training/articles/perf-jni)
