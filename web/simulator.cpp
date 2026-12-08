#include "modbus.hpp"

#include <array>
#include <cstdint>

namespace {
MotorController motor;
ModbusProcessor gateway(motor);
std::array<std::uint16_t, 4> registers{};

auto request(std::uint8_t function, std::uint8_t address, std::uint8_t value) {
  return std::vector<std::uint8_t>{0, 1, 0, 0, 0, 6, 1, function, 0, address, 0, value};
}
}

extern "C" {

void sim_reset() {
  motor = MotorController{};
  registers.fill(0);
}

int sim_step(std::uint32_t now, std::uint8_t flags, std::uint8_t command) {
  const Inputs inputs{(flags & 1) != 0, (flags & 2) != 0,
                      (flags & 4) != 0, (flags & 8) != 0};
  int exception = 0;
  if (command != 0) {
    const auto reply = gateway.process(request(6, 4, command), inputs, now);
    if ((reply.at(7) & 0x80) != 0)
      exception = reply.at(8);
  }

  const auto reply = gateway.process(request(3, 0, 4), inputs, now);
  for (std::size_t i = 0; i < registers.size(); ++i) {
    const auto offset = 9 + 2 * i;
    registers[i] = std::uint16_t((reply.at(offset) << 8) | reply.at(offset + 1));
  }
  return exception;
}

std::uint16_t sim_register(std::uint8_t address) {
  return registers.at(address);
}

}
