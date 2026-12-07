#include "demo_terminal.hpp"
#include "modbus.hpp"
#include <array>
#include <iomanip>

namespace {
using Frame = std::vector<std::uint8_t>;

Frame request(std::uint8_t function, std::uint8_t address, std::uint8_t value) {
    return {0, 1, 0, 0, 0, 6, 1, function, 0, address, 0, value};
}

void demo(bool fast) {
    const bool color = demo_terminal::color_enabled();
    demo_terminal::write("PLC | P-401B oily water transfer pump | SIMULATED", "\033[1;36m", color);
    std::cout << "\nModbus TCP unit 1 | In-memory frames | 1.5 s startup timer\n\n"
              << "  t (ms)   STATE      SEQ    INPUTS    EVENT\n";

    MotorController motor;
    ModbusProcessor gateway(motor);
    const Inputs healthy{false, true, true, false};
    const Inputs emergency{true, true, true, false};
    auto show = [&](std::uint32_t now, const Inputs& inputs, const char* event, const char* tone) {
        const auto response = gateway.process(request(3, 0, 4), inputs, now);
        const auto state = response.at(10);
        const std::uint32_t sequence = (std::uint32_t(response.at(11)) << 24) |
                                       (std::uint32_t(response.at(12)) << 16) |
                                       (std::uint32_t(response.at(13)) << 8) | response.at(14);
        const std::array<const char*, 5> states = {"STOPPED", "STARTING", "RUNNING", "STOPPING", "TRIPPED"};
        std::cout << "  " << std::left << std::setw(9) << now << std::setw(11) << states.at(state)
                  << std::setw(7) << sequence << "0x" << std::setw(8) << std::hex
                  << unsigned(response.at(16)) << std::dec << std::right;
        demo_terminal::write(event, tone, color);
        std::cout << '\n';
        demo_terminal::step(fast);
    };
    auto command = [&](std::uint8_t value, std::uint32_t now, const Inputs& inputs) {
        const auto frame = request(6, 4, value);
        return gateway.process(frame, inputs, now) == frame;
    };

    show(0, healthy, "Permissives healthy", "\033[32m");
    if (!command(1, 100, healthy)) throw std::logic_error("start rejected");
    show(100, healthy, "Start accepted", "\033[33m");
    show(1600, healthy, "Motor running", "\033[32m");
    show(2350, emergency, "TRIP: emergency stop", "\033[31m");
    if (command(3, 2600, emergency)) throw std::logic_error("unsafe reset accepted");
    show(2600, emergency, "ALERT: reset blocked", "\033[31m");
    if (!command(3, 3300, healthy)) throw std::logic_error("healthy reset rejected");
    show(3300, healthy, "Interlocks cleared; reset accepted", "\033[32m");
    std::cout << "\nReplay complete. Input bits: E-stop, guard, pressure, overload.\n";
}
}

int main(int argc, char** argv) {
    const std::string_view flag = argc > 1 ? argv[1] : "--demo";
    if (argc == 2 && flag == "--help") {
        std::cout << "Usage: plc-safety [--demo [--fast] | --help]\n";
        return 0;
    }
    if (flag != "--demo" || argc > 3 || (argc == 3 && std::string_view(argv[2]) != "--fast")) {
        std::cerr << "Unsupported command arguments (see --help)\n";
        return 2;
    }
    try {
        demo(argc == 3);
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "Simulation error: " << error.what() << '\n';
        return 1;
    }
}
