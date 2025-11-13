#include "edge_detector.h"
#include <opencv2/opencv.hpp>
#include <opencv2/imgproc.hpp>
#include <android/log.h>

#define LOG_TAG "EdgeDetector"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

namespace edgedetector {

EdgeDetector::EdgeDetector() {
    LOGI("EdgeDetector initialized");
}

EdgeDetector::~EdgeDetector() {
    LOGI("EdgeDetector destroyed");
}

std::vector<uint8_t> EdgeDetector::processFrame(
    const uint8_t* inputData,
    int width,
    int height,
    bool applyEdgeDetection
) {
    auto startTime = std::chrono::high_resolution_clock::now();
    
    try {
        // Convert RGBA to OpenCV Mat
        cv::Mat rgba(height, width, CV_8UC4, (void*)inputData);
        cv::Mat gray, edges, result;
        
        // Convert to grayscale
        cv::cvtColor(rgba, gray, cv::COLOR_RGBA2GRAY);
        
        if (applyEdgeDetection) {
            // Apply Gaussian blur to reduce noise
            cv::GaussianBlur(gray, gray, cv::Size(5, 5), 1.5);
            
            // Apply Canny edge detection
            cv::Canny(gray, edges, 50, 150);
            
            // Convert back to RGBA for display
            cv::cvtColor(edges, result, cv::COLOR_GRAY2RGBA);
        } else {
            // Just convert grayscale back to RGBA
            cv::cvtColor(gray, result, cv::COLOR_GRAY2RGBA);
        }
        
        // Convert Mat to vector
        std::vector<uint8_t> outputData(result.data, result.data + (width * height * 4));
        
        auto endTime = std::chrono::high_resolution_clock::now();
        auto duration = std::chrono::duration_cast<std::chrono::milliseconds>(endTime - startTime);
        
        LOGI("Frame processed in %ld ms", duration.count());
        
        return outputData;
        
    } catch (const cv::Exception& e) {
        LOGE("OpenCV error: %s", e.what());
        return std::vector<uint8_t>(width * height * 4, 0);
    }
}

cv::Mat EdgeDetector::detectEdges(const cv::Mat& input) {
    cv::Mat edges;
    
    // Apply Canny edge detection with optimal parameters
    cv::Canny(input, edges, 50, 150, 3);
    
    return edges;
}

cv::Mat EdgeDetector::applyGaussianBlur(const cv::Mat& input, int kernelSize) {
    cv::Mat blurred;
    cv::GaussianBlur(input, blurred, cv::Size(kernelSize, kernelSize), 0);
    return blurred;
}

} // namespace edgedetector
