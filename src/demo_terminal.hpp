#pragma once
#include <cstdlib>
#include <iostream>
#include <string_view>
#include <thread>
#include <chrono>
#ifdef _WIN32
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <windows.h>
#else
#include <unistd.h>
#endif

namespace demo_terminal {
inline bool color_enabled() {
    const char* no_color = std::getenv("NO_COLOR");
    if (no_color && *no_color) return false;
#ifdef _WIN32
    auto output = GetStdHandle(STD_OUTPUT_HANDLE);
    DWORD mode;
    return GetConsoleMode(output, &mode) &&
           SetConsoleMode(output, mode | ENABLE_VIRTUAL_TERMINAL_PROCESSING);
#else
    return isatty(STDOUT_FILENO);
#endif
}

inline void write(std::string_view label, std::string_view tone, bool color) {
    if (color) std::cout << tone;
    std::cout << label;
    if (color) std::cout << "\033[0m";
}

inline void step(bool fast) {
    std::cout << std::flush;
    if (!fast) std::this_thread::sleep_for(std::chrono::milliseconds(550));
}
}
