#include <jni.h>
#include <android/log.h>
#include "edge_detector.h"

#define LOG_TAG "JNI_Bridge"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)

static edgedetector::EdgeDetector* g_detector = nullptr;

extern "C" {

JNIEXPORT void JNICALL
Java_com_edgedetector_renderer_EdgeDetectorRenderer_nativeInit(
    JNIEnv* env,
    jobject /* this */
) {
    if (g_detector == nullptr) {
        g_detector = new edgedetector::EdgeDetector();
        LOGI("Native EdgeDetector initialized");
    }
}

JNIEXPORT jbyteArray JNICALL
Java_com_edgedetector_renderer_EdgeDetectorRenderer_nativeProcessFrame(
    JNIEnv* env,
    jobject /* this */,
    jbyteArray inputData,
    jint width,
    jint height
) {
    if (g_detector == nullptr) {
        g_detector = new edgedetector::EdgeDetector();
    }
    
    // Get input data
    jbyte* inputBytes = env->GetByteArrayElements(inputData, nullptr);
    jsize inputLength = env->GetArrayLength(inputData);
    
    // Process frame
    std::vector<uint8_t> outputData = g_detector->processFrame(
        reinterpret_cast<uint8_t*>(inputBytes),
        width,
        height,
        true
    );
    
    // Release input data
    env->ReleaseByteArrayElements(inputData, inputBytes, JNI_ABORT);
    
    // Create output array
    jbyteArray outputArray = env->NewByteArray(outputData.size());
    env->SetByteArrayRegion(
        outputArray,
        0,
        outputData.size(),
        reinterpret_cast<const jbyte*>(outputData.data())
    );
    
    return outputArray;
}

JNIEXPORT void JNICALL
Java_com_edgedetector_renderer_EdgeDetectorRenderer_nativeRelease(
    JNIEnv* env,
    jobject /* this */
) {
    if (g_detector != nullptr) {
        delete g_detector;
        g_detector = nullptr;
        LOGI("Native EdgeDetector released");
    }
}

} // extern "C"
