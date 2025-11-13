#ifndef EDGE_DETECTOR_H
#define EDGE_DETECTOR_H

#include <vector>
#include <chrono>
#include <opencv2/core.hpp>

namespace edgedetector {

class EdgeDetector {
public:
    EdgeDetector();
    ~EdgeDetector();
    
    std::vector<uint8_t> processFrame(
        const uint8_t* inputData,
        int width,
        int height,
        bool applyEdgeDetection = true
    );
    
private:
    cv::Mat detectEdges(const cv::Mat& input);
    cv::Mat applyGaussianBlur(const cv::Mat& input, int kernelSize = 5);
};

} // namespace edgedetector

#endif // EDGE_DETECTOR_H
