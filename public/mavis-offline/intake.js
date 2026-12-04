import {
  buildIntakeMessage,
  getDocumentOptions,
  getRoleOptions,
  getStageOptions,
  getTopicQuestions,
  normalizeDigits,
  validateIntake,
} from "./intake-core.mjs";

const form = document.getElementById("intake-form");
const topicSelect = document.getElementById("topic");
const roleSelect = document.getElementById("role");
const stageSelect = document.getElementById("stage");
const topicFields = document.getElementById("topic-fields");
const documentOptions = document.getElementById("document-options");
const preview = document.getElementById("preview");
const messagePreview = document.getElementById("message-preview");
const status = document.getElementById("form-status");
const contactChannelPicker = document.getElementById("contact-channels");
const copyOpenButton = document.getElementById("copy-open");
let contactChannels = [];
const isEmbedded = Boolean(document.getElementById("intake-section"));
const stepPanels = [...document.querySelectorAll("[data-step-panel]")];
const stepIndicators = [...document.querySelectorAll("[data-step-indicator]")];
let currentStep = 1;
let renderedTopic = topicSelect.value;

const topicLabels = Object.fromEntries(
  [...topicSelect.options]
    .filter((option) => option.value)
    .map((option) => [option.value, option.textContent]),
);

const CHANNEL_LABELS = { whatsapp: "واتساپ", bale: "بله", rubika: "روبیکا" };
const CHANNEL_DESCRIPTIONS = { whatsapp: "گفت‌وگوی مستقیم", bale: "کپی متن و بازکردن صفحه بله", rubika: "کپی متن و بازکردن صفحه روبیکا" };

function copyTextSynchronously(value) {
  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.setAttribute("aria-hidden", "true");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.left = "-10000px";
  field.style.opacity = "0.01";
  document.body.appendChild(field);
  field.focus({ preventScroll: true });
  field.select();
  field.setSelectionRange(0, field.value.length);
  let copied = false;
  try { copied = document.execCommand("copy"); } catch {}
  field.remove();
  return copied;
}

let manualCopyReady = false;

function createChannelIcon(platform) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "22");
  svg.setAttribute("height", "22");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const paths = platform === "rubika"
    ? ["M12 2.75 20 7.35v9.3L12 21.25 4 16.65v-9.3L12 2.75Z", "m4 7.35 8 4.65 8-4.65M12 12v9.25M8 5.05l8 4.6"]
    : ["M20 11a8 8 0 0 1-8 8H5l1.2-3.1A8 8 0 1 1 20 11Z"];
  for (const d of paths) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  if (platform === "bale") {
    const letter = document.createElementNS(ns, "text");
    letter.setAttribute("x", "12");
    letter.setAttribute("y", "15.7");
    letter.setAttribute("text-anchor", "middle");
    letter.setAttribute("font-size", "9");
    letter.setAttribute("font-weight", "800");
    letter.setAttribute("fill", "currentColor");
    letter.setAttribute("stroke", "none");
    letter.textContent = "ب";
    svg.append(letter);
  }
  return svg;
}

function validatePublicChannel(channel) {
  if (!channel || !["whatsapp", "bale", "rubika"].includes(channel.platform)) return null;
  try {
    const url = new URL(channel.url);
    const hosts = { whatsapp: "wa.me", bale: "ble.ir", rubika: "rubika.ir" };
    if (url.protocol !== "https:" || url.hostname.toLowerCase() !== hosts[channel.platform]) return null;
    if (url.username || url.password || url.search || url.hash) return null;
    if (channel.platform !== "whatsapp" && !/^\/[A-Za-z0-9._-]{3,64}\/?$/.test(url.pathname)) return null;
    if (channel.platform === "whatsapp" && !/^\/[0-9]{10,15}$/.test(url.pathname)) return null;
    return { platform: channel.platform, label: String(channel.label || CHANNEL_LABELS[channel.platform]).slice(0, 60), url: url.toString() };
  } catch { return null; }
}

function renderContactChannels() {
  if (!contactChannelPicker) return;
  contactChannelPicker.replaceChildren();
  contactChannels.forEach((channel, index) => {
    const label = document.createElement("label");
    label.className = "contact-channel-option" + (index === 0 ? " is-selected" : "");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "contactChannel";
    input.value = channel.platform;
    input.checked = index === 0;
    input.addEventListener("change", updateCopyOpenLabel);
    const mark = document.createElement("span");
    mark.className = "contact-channel-mark contact-channel-mark-" + channel.platform;
    mark.setAttribute("aria-hidden", "true");
    if (channel.platform === "whatsapp") mark.textContent = "☎";
    else mark.append(createChannelIcon(channel.platform));
    const copy = document.createElement("span");
    copy.className = "contact-channel-copy";
    const title = document.createElement("strong");
    title.textContent = CHANNEL_LABELS[channel.platform] || channel.label;
    const description = document.createElement("small");
    description.textContent = CHANNEL_DESCRIPTIONS[channel.platform];
    const check = document.createElement("span");
    check.className = "contact-channel-check";
    check.setAttribute("aria-hidden", "true");
    check.textContent = "✓";
    copy.append(title, description);
    label.append(input, mark, copy, check);
    contactChannelPicker.append(label);
  });
  contactChannelPicker.hidden = contactChannels.length === 0;
  if (copyOpenButton) copyOpenButton.hidden = contactChannels.length === 0;
  updateCopyOpenLabel();
}

function updateCopyOpenLabel() {
  if (!copyOpenButton) return;
  const options = contactChannelPicker?.querySelectorAll(".contact-channel-option") || [];
  options.forEach((option) => {
    const input = option.querySelector('input[name="contactChannel"]');
    option.classList.toggle("is-selected", Boolean(input?.checked));
  });
  const selected = contactChannelPicker?.querySelector('input[name="contactChannel"]:checked');
  copyOpenButton.textContent = selected ? (selected.value === "whatsapp" ? "بازکردن واتساپ با متن آماده" : "کپی متن و بازکردن " + CHANNEL_LABELS[selected.value]) : "راه پیام‌رسان در دسترس نیست";
}

async function loadPublicContactChannels() {
  try {
    const response = await fetch("/api/social-links", { headers: { Accept: "application/json" } });
    if (!response.ok) return;
    const data = await response.json();
    if (!Array.isArray(data.channels)) return;
    const seen = new Set();
    contactChannels = data.channels.map(validatePublicChannel).filter((channel) => {
      if (!channel || seen.has(channel.platform)) return false;
      seen.add(channel.platform);
      return true;
    });
    renderContactChannels();
  } catch {
    // Offline mode keeps the copy-only path available.
  }
}

function fillSelect(select, values, placeholder) {
  const selected = select.value;
  select.replaceChildren(new Option(placeholder, ""));
  for (const value of values) select.add(new Option(value, value));
  if (values.includes(selected)) select.value = selected;
}

function createField(question, index, previousValue = "") {
  const wrapper = document.createElement("div");
  wrapper.className = "field";
  const id = "topic-detail-" + index;
  const labelNode = document.createElement("label");
  labelNode.htmlFor = id;
  labelNode.textContent = question.question;
  wrapper.append(labelNode);

  const control = question.type === "select"
    ? document.createElement("select")
    : document.createElement("input");
  control.id = id;
  control.name = "topicDetail";
  control.dataset.label = question.label;
  if (question.required) control.required = true;

  if (question.type === "select") {
    control.add(new Option("انتخاب کنید", ""));
    for (const optionText of question.options || []) {
      control.add(new Option(optionText, optionText));
    }
  } else {
    control.type = "text";
    control.maxLength = 250;
  }
  control.value = previousValue;
  wrapper.append(control);
  return wrapper;
}

function renderTopicFields() {
  const topic = topicSelect.value;
  const sameTopic = topic === renderedTopic;

  const previousValues = sameTopic
    ? Object.fromEntries(
        [...topicFields.querySelectorAll("[data-label]")].map(
          (field) => [field.dataset.label, field.value],
        ),
      )
    : {};

  const previousDocumentStatuses = Object.fromEntries(
    [...documentOptions.querySelectorAll("select[data-document]")].map(
      (field) => [field.dataset.document, field.value],
    ),
  );

  topicFields.replaceChildren();
  documentOptions.replaceChildren();

  const documentStatusOptions = [
    ["", "وضعیت را انتخاب کنید"],
    ["available", "در اختیار دارم"],
    ["missing", "در اختیار ندارم"],
    ["later", "بعداً ارائه می‌کنم"],
    ["not_applicable", "مرتبط نیست"],
  ];

  getDocumentOptions(topic).forEach((label, index) => {
    const wrapper = document.createElement("div");
    wrapper.className = "document-status";

    const labelNode = document.createElement("label");
    const id = "document-status-" + index;
    labelNode.htmlFor = id;
    labelNode.textContent = label;

    const select = document.createElement("select");
    select.id = id;
    select.name = "documentStatus";
    select.dataset.document = label;

    for (const [value, text] of documentStatusOptions) {
      select.add(new Option(text, value));
    }
    select.value = previousDocumentStatuses[label] || "";

    wrapper.append(labelNode, select);
    documentOptions.append(wrapper);
  });

  if (!topic) {
    topicFields.innerHTML =
      '<p class="hint field full">پس از انتخاب موضوع، پرسش‌های متناسب با نقش و مرحله شما نمایش داده می‌شوند.</p>';
    renderedTopic = topic;
    return;
  }

  const questions = getTopicQuestions(topic, roleSelect.value, stageSelect.value);

  questions.forEach((question, index) => {
    topicFields.append(
      createField(question, index, previousValues[question.label] || ""),
    );
  });

  renderedTopic = topic;
}
function updateTopicOptions(resetRole = false) {
  const topic = topicSelect.value;
  fillSelect(roleSelect, getRoleOptions(topic), topic ? "نقش خود را انتخاب کنید" : "ابتدا موضوع را انتخاب کنید");
  fillSelect(stageSelect, getStageOptions(topic), topic ? "مرحله فعلی را انتخاب کنید" : "ابتدا موضوع را انتخاب کنید");
  if (resetRole) {
    roleSelect.value = "";
    stageSelect.value = "";
  }
  renderTopicFields();
}

function getData() {
  const data = Object.fromEntries(new FormData(form).entries());
  data.phone = normalizeDigits(data.phone);
  data.documentStatuses = Object.fromEntries(
    [...documentOptions.querySelectorAll("select[data-document]")].map(
      (field) => [field.dataset.document, field.value],
    ),
  );
  data.documents = Object.entries(data.documentStatuses)
    .filter(([, value]) => value === "available")
    .map(([label]) => label);
  data.caseConsent = form.elements.caseConsent.checked;
  data.thirdPartyNotice = form.elements.thirdPartyNotice.checked;
  data.marketingConsent = form.elements.marketingConsent.checked;
  data.topicDetails = {};
  topicFields.querySelectorAll("[data-label]").forEach((field) => {
    data.topicDetails[field.dataset.label] = field.value;
  });
  data.topicLabel = topicLabels[data.topic] || "سایر موضوعات";
  return data;
}

function setStep(step) {
  currentStep = Math.min(4, Math.max(1, step));
  for (const panel of stepPanels) {
    panel.hidden = Number(panel.dataset.stepPanel) !== currentStep;
  }
  for (const indicator of stepIndicators) {
    if (Number(indicator.dataset.stepIndicator) === currentStep) {
      indicator.setAttribute("aria-current", "step");
    } else {
      indicator.removeAttribute("aria-current");
    }
  }
  status.textContent = "مرحله " + currentStep + " از ۴";
  if (currentStep !== 4) preview.hidden = true;
  const heading = document.querySelector('[data-step-panel="' + currentStep + '"] h2');
  if (heading) {
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function validateCurrentStep() {
  const panel = stepPanels.find((item) => Number(item.dataset.stepPanel) === currentStep);
  if (!panel) return false;
  const radioNames = new Set();
  for (const field of panel.querySelectorAll("input, select, textarea")) {
    if (!field.required) continue;
    if (field.type === "radio") {
      if (radioNames.has(field.name)) continue;
      radioNames.add(field.name);
      if (!panel.querySelector('input[name="' + field.name + '"]:checked')) {
        field.reportValidity();
        return false;
      }
    } else if (!field.checkValidity()) {
      field.reportValidity();
      return false;
    }
  }
  return true;
}

function createTrackingId() {
  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  const suffix = globalThis.crypto?.randomUUID?.().replace(/-/g, "").slice(0, 8)
    || Math.random().toString(36).slice(2, 10).toUpperCase();
  return "MAV-" + stamp + "-" + suffix;
}

topicSelect.addEventListener("change", () => updateTopicOptions(true));
document.addEventListener("mavis:topic-detected", (event) => {
  const topic = event.detail?.topic;
  if (!topic || !topicLabels[topic]) return;
  const previousTopic = topicSelect.value;
  topicSelect.value = topic;
  updateTopicOptions(previousTopic !== topic);
});
roleSelect.addEventListener("change", renderTopicFields);
stageSelect.addEventListener("change", renderTopicFields);

document.querySelectorAll("[data-next-step]").forEach((button) => {
  button.addEventListener("click", () => {
    if (validateCurrentStep()) setStep(Number(button.dataset.nextStep));
  });
});
document.querySelectorAll("[data-prev-step]").forEach((button) => {
  button.addEventListener("click", () => setStep(Number(button.dataset.prevStep)));
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (isEmbedded ? !form.reportValidity() : !validateCurrentStep()) return;
  const data = getData();
  const errors = validateIntake(data);
  if (errors.length) {
    status.textContent = errors.join(" ");
    preview.hidden = true;
    return;
  }
  const timestamp = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    dateStyle: "full", timeStyle: "short", timeZone: "Asia/Tehran",
  }).format(new Date());
  messagePreview.value = buildIntakeMessage(data, { trackingId: createTrackingId(), timestamp });
  manualCopyReady = false;
  preview.hidden = false;
  status.textContent = "گزارش پذیرش آماده شد. پاسخ‌ها و اولویت پیشنهادی را بازبینی کنید؛ این شناسه فقط محلی است و در سرور ثبت نشده است.";
  preview.scrollIntoView({ behavior: "smooth", block: "start" });
});

function copyMessage() {
  manualCopyReady = false;
  const message = messagePreview.value;
  if (!message) return false;
  if (copyTextSynchronously(message)) {
    status.textContent = "متن کامل گزارش کپی شد.";
    return true;
  }
  messagePreview.focus();
  messagePreview.select();
  status.textContent = "کپی خودکار ممکن نشد؛ متن کامل انتخاب شده است. از منوی گوشی گزینه «کپی» را بزنید.";
  return false;
}

document.getElementById("copy-only").addEventListener("click", copyMessage);
copyOpenButton?.addEventListener("click", async () => {
  const message = messagePreview.value;
  const selected = contactChannelPicker?.querySelector('input[name="contactChannel"]:checked');
  const channel = contactChannels.find((item) => item.platform === selected?.value);
  if (!channel || !navigator.onLine) {
    copyMessage();
    status.textContent += " اگر اینترنت در دسترس نیست، متن را نگه دارید و پس از اتصال ارسال کنید.";
    return;
  }
  const destination = new URL(channel.url);
  if (channel.platform === "whatsapp") {
    destination.searchParams.set("text", message);
    window.open(destination.toString(), "_blank", "noopener,noreferrer");
    status.textContent = "گفت‌وگوی واتساپ باز شد؛ متن آماده را بررسی کنید و خودتان ارسال کنید.";
    return;
  }

  // Manual fallback is a separate user gesture, so opening the messenger is reliable.
  if (manualCopyReady) {
    manualCopyReady = false;
    window.open(destination.toString(), "_blank", "noopener,noreferrer");
    status.textContent = "صفحه " + CHANNEL_LABELS[channel.platform] + " باز شد؛ متن کپی‌شده را در گفت‌وگو جای‌گذاری و ارسال کنید.";
    return;
  }

  // Reserve the tab synchronously, then wait for the clipboard write before switching apps.
  const messengerTab = window.open("about:blank", "_blank");
  let copied = false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(message);
      copied = true;
    } catch {}
  }
  if (!copied) copied = copyTextSynchronously(message);

  if (copied) {
    if (messengerTab) messengerTab.location.replace(destination.toString());
    else window.location.assign(destination.toString());
    status.textContent = "متن کامل گزارش کپی شد؛ صفحه " + CHANNEL_LABELS[channel.platform] + " باز شد. متن را جای‌گذاری و ارسال کنید.";
    return;
  }

  messengerTab?.close();
  manualCopyReady = true;
  messagePreview.focus();
  messagePreview.select();
  status.textContent = "کپی خودکار ممکن نشد؛ متن کامل انتخاب شده است. از منوی گوشی «کپی» را بزنید و سپس همین دکمه را دوباره لمس کنید تا " + CHANNEL_LABELS[channel.platform] + " باز شود.";
});

form.addEventListener("reset", () => {
  Promise.resolve().then(() => {
    updateTopicOptions(true);
    if (!isEmbedded) setStep(1);
    preview.hidden = true;
    status.textContent = "فرم پاک شد. هیچ اطلاعاتی ذخیره نشده بود.";
  });
});

updateTopicOptions(true);
loadPublicContactChannels();
if (!isEmbedded) setStep(1);
