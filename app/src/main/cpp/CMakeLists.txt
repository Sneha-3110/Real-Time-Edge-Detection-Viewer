cmake_minimum_required(VERSION 3.22.1)

project("edge_detector")

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# OpenCV
set(OpenCV_DIR ${CMAKE_SOURCE_DIR}/../../../../../opencv/sdk/native/jni)
find_package(OpenCV REQUIRED)

include_directories(${OpenCV_INCLUDE_DIRS})

add_library(edge_detector SHARED
    edge_detector.cpp
    jni_bridge.cpp
)

target_link_libraries(edge_detector
    ${OpenCV_LIBS}
    log
    android
)
