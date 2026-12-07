const block = document.querySelector(".command");
const command = block.querySelector("code");
const status = block.querySelector(".feedback");
const platforms = [...block.querySelectorAll("[data-command]")];

for (const button of platforms) {
  button.addEventListener("click", () => {
    for (const option of platforms) option.setAttribute("aria-pressed", String(option === button));
    command.textContent = button.dataset.command;
    status.textContent = "";
  });
}

block.querySelector(".copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(command.textContent);
    status.textContent = "Command copied.";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(command);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = "Command selected. Use your keyboard’s copy shortcut.";
  }
});
