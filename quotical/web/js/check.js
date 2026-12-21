// The end-to-end check's steps (scripts/check_e2e.py). app.js loads this only when the app was
// started with --e2e-check, which keeps all data and files in the check's work folder. Each step
// uses the real buttons and fields, as a user does. The texts are made up by the check script.

export async function run(texts) {
  const $ = (id) => document.getElementById(id);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const log = [];
  const errors = [];
  window.addEventListener("error", (e) => errors.push(String(e.message)));
  async function until(test, what, ms = 20000) {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (test()) return; await sleep(100); }
    throw new Error(`Timed out waiting for ${what}; status: ${$("status").textContent}`);
  }
  const status = () => $("status").textContent;
  async function clickAndWait(id, pattern, what) {
    $("status").textContent = "";
    $(id).click();
    await until(() => pattern.test(status()), what);
    log.push(status());
  }
  function type(id, text) {
    const field = $(id);
    field.value = text;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const pick = (container, label) => {
    const button = [...$(container).querySelectorAll("button")].find((b) => b.textContent.startsWith(label));
    if (!button) throw new Error(`No ${label} button in ${container}`);
    button.click();
  };
  const checked = (container) => $(container).querySelector('[aria-checked="true"]').textContent;
  const mode = async (name) => {
    document.querySelector(`#modes [data-mode="${name}"]`).click();
    await sleep(300);
  };
  const scale = () => Number(checked("scales").match(/\d/)[0]);
  const size = (label) => {
    const [w, h] = checked("sizes").replace(label, "").split("×").map((n) => Number(n.trim()));
    return [w * scale(), h * scale()];
  };

  await until(() => window.pywebview?.api && /^v\d/.test($("version").textContent), "the version label");
  await document.fonts.ready;
  const result = { version: $("version").textContent, viewLogsShown: !$("view-logs").hidden };

  // Quote image: a style from the gallery, Square, PNG then JPG.
  await mode("single");
  type("quote", texts.quote);
  type("author", texts.author);
  const swatches = $("gallery").querySelectorAll(".swatch");
  result.styleCount = swatches.length;
  swatches[Math.min(2, swatches.length - 1)].click();
  pick("sizes", "Square");
  pick("scales", "1");
  pick("formats", "PNG");
  await sleep(300);
  result.quoteSize = size("Square");
  await clickAndWait("save-image", /^Saved /, "the PNG save");
  pick("formats", "JPG");
  await clickAndWait("save-image", /^Saved /, "the JPG save");

  // A custom style, through the app's own dialog.
  $("save-style").click();
  await until(() => $("dialog").open, "the save style dialog");
  $("dialog-input").value = texts.style;
  $("dialog-confirm").click();
  await until(() => /^Saved style /.test(status()), "the style save");
  log.push(status());

  // Post image with a picture from a file.
  await mode("post");
  type("post-name", texts.postName);
  type("post-text", texts.postText);
  await clickAndWait("choose-avatar", /^Picture set from /, "the post picture");

  // Profiles: save two, fill the fields from the first, then delete the second.
  await clickAndWait("save-profile", /^Saved profile /, "the profile save");
  const picture = $("avatar-preview").src;
  $("remove-avatar").click();
  type("post-name", texts.otherName);
  await clickAndWait("save-profile", /^Saved profile /, "the second profile save");
  const rows = () => [...$("profiles").children];
  rows()[0].querySelector(".profile-use").click();
  result.profileFilled = $("post-name").value === texts.postName && $("avatar-preview").src === picture
    && !$("avatar-preview").hidden && rows()[0].classList.contains("current") && $("save-profile").hidden;
  rows()[1].querySelector(".profile-delete").click();
  await until(() => $("dialog").open, "the delete profile dialog");
  $("dialog-confirm").click();
  await until(() => /^Deleted profile /.test(status()), "the profile delete");
  log.push(status());
  result.profilesLeft = rows().length;

  pick("sizes", "Portrait");
  pick("formats", "PNG");
  await sleep(300);
  result.postSize = size("Portrait");
  await clickAndWait("save-image", /^Saved /, "the post save");

  // Carousel from a text file, every slide saved into a new folder.
  await mode("carousel");
  $("open-text").click();
  await until(() => /^Opened /.test(status()) || $("dialog").open, "the text file");
  if ($("dialog").open) { $("dialog-confirm").click(); await until(() => /^Opened /.test(status()), "the text file"); }
  log.push(status());
  pick("sizes", "Portrait");
  pick("formats", "PNG");
  await sleep(500);
  result.slideSize = size("Portrait");
  await clickAndWait("save-all", /^Saved \d+ slides? to /, "the slides save");
  // The filmstrip only draws in a visible window, so the count comes from the save.
  result.slides = Number(status().match(/^Saved (\d+)/)[1]);

  await sleep(800); // Saved work is written half a second after the last change.
  result.status = log;
  result.errors = errors;
  return result;
}
