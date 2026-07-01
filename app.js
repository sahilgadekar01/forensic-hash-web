// ===============================
// DOM Elements
// ===============================

const textTab = document.getElementById("text-tab");
const fileTab = document.getElementById("file-tab");

const textSection = document.getElementById("text-section");
const fileSection = document.getElementById("file-section");

const results = document.getElementById("results");
const fileInput = document.getElementById("fileInput");
const dropArea = document.getElementById("dropArea");

const generateTextBtn = document.getElementById("generateTextBtn");
const generateFileBtn = document.getElementById("generateFileBtn");
const browseBtn = document.getElementById("browseBtn");
const copyAllBtn = document.getElementById("copyAllBtn");
const saveTxtBtn = document.getElementById("saveTxtBtn");
const exportPdfBtn = document.getElementById("exportPdfBtn");
const printBtn = document.getElementById("printBtn");
const cancelHashBtn = document.getElementById("cancelHashBtn");
const statusMessage = document.getElementById("statusMessage");

let selectedFile = null;
let hashWorker = null;
let isProcessing = false;

if (
  typeof Worker === "undefined" ||
  typeof Blob === "undefined" ||
  typeof URL === "undefined" ||
  typeof TextEncoder === "undefined"
) {
  alert("This browser does not support the required features for hash generation. Please use a modern browser like Chrome, Edge, or Firefox.");
}

// ===============================
// Tab Switching
// ===============================

textTab.addEventListener("click", () => {
  textTab.classList.add("active");
  fileTab.classList.remove("active");

  textSection.style.display = "block";
  fileSection.style.display = "none";
});

fileTab.addEventListener("click", () => {
  fileTab.classList.add("active");
  textTab.classList.remove("active");

  fileSection.style.display = "block";
  textSection.style.display = "none";
});

// ===============================
// State Helpers
// ===============================

function setProcessingState(processing) {
  isProcessing = processing;

  generateTextBtn.disabled = processing;
  generateFileBtn.disabled = processing;
  browseBtn.disabled = processing;
  fileInput.disabled = processing;

  const copyButtons = document.querySelectorAll(".copy-btn");
  copyButtons.forEach((btn) => {
    btn.disabled = processing;
  });

  copyAllBtn.disabled = processing;
  saveTxtBtn.disabled = processing;
  exportPdfBtn.disabled = processing;
  printBtn.disabled = processing;

  cancelHashBtn.style.display = processing ? "inline-block" : "none";

  if (processing) {
    generateTextBtn.innerText = "Processing...";
    generateFileBtn.innerText = "Processing...";
    statusMessage.innerText = "Hash generation in progress...";
  } else {
    generateTextBtn.innerText = "Generate Text Hash";
    generateFileBtn.innerText = "Generate File Hash";
  }
}

function setSelectedFile(file) {
  if (!file) return;

  selectedFile = file;

  document.getElementById("fileName").innerText = file.name || "-";
  document.getElementById("filePath").innerText = "Browser-selected file";
  document.getElementById("fileSize").innerText = formatBytes(file.size || 0);
  document.getElementById("fileDate").innerText = file.lastModified
    ? new Date(file.lastModified).toLocaleString()
    : "-";
}

function resetProgress() {
  const progress = document.getElementById("progressBar");
  progress.style.width = "0%";
  progress.innerText = "0%";
  progress.setAttribute("aria-valuenow", "0");
  statusMessage.innerText = "Ready";
}

function setProgress(percent, text) {
  const progress = document.getElementById("progressBar");
  progress.style.width = `${percent}%`;
  progress.innerText = text;
  progress.setAttribute("aria-valuenow", String(percent));
  statusMessage.innerText = text;
}

function clearResults() {
  document.getElementById("md5Hash").innerText = "-";
  document.getElementById("sha1Hash").innerText = "-";
  document.getElementById("sha256Hash").innerText = "-";
  document.getElementById("sha384Hash").innerText = "-";
  results.style.display = "none";
}

function displayHashes(hash) {
  results.style.display = "block";
  document.getElementById("md5Hash").innerText = hash.md5 || "-";
  document.getElementById("sha1Hash").innerText = hash.sha1 || "-";
  document.getElementById("sha256Hash").innerText = hash.sha256 || "-";
  document.getElementById("sha384Hash").innerText = hash.sha384 || "-";
}

function stopWorker() {
  if (hashWorker) {
    hashWorker.terminate();
    hashWorker = null;
  }
  setProcessingState(false);
}

cancelHashBtn.addEventListener("click", () => {
  stopWorker();
  setProgress(0, "Cancelled");
  statusMessage.innerText = "Hashing cancelled.";
});

// ===============================
// Worker Helpers
// ===============================

function startHashWorker(payload) {
  return new Promise((resolve, reject) => {
    stopWorker();
    setProcessingState(true);

    try {
  hashWorker = new Worker("./hashWorker.js");
} catch (error) {
  setProcessingState(false);
  reject(new Error("Your browser could not start the background hashing worker."));
  return;
}

    hashWorker.onmessage = (event) => {
      const { type, percent, text, hash, message } = event.data;

      if (type === "progress") {
        setProgress(percent, text);
        return;
      }

      if (type === "done") {
        displayHashes(hash);

        if (payload.type === "file") {
          setProgress(100, "Completed");
        }

        stopWorker();
        resolve(hash);
        return;
      }

      if (type === "error") {
        stopWorker();
        reject(new Error(message || "Hash worker failed."));
      }
    };

    hashWorker.onerror = (error) => {
      stopWorker();
      reject(error);
    };

    hashWorker.postMessage(payload);
  });
}

// ===============================
// Browse File
// ===============================

browseBtn.addEventListener("click", () => {
  if (isProcessing) return;
  fileInput.click();
});

fileInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;

  clearResults();
  resetProgress();
  setSelectedFile(file);
});

// ===============================
// Drag & Drop
// ===============================

["dragenter", "dragover"].forEach((eventName) => {
  dropArea.addEventListener(eventName, (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (isProcessing) return;
    dropArea.style.background = "#f6fbff";
    dropArea.style.borderColor = "#0F4C81";
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropArea.addEventListener(eventName, (event) => {
    event.preventDefault();
    event.stopPropagation();
    dropArea.style.background = "";
    dropArea.style.borderColor = "";
  });
});

dropArea.addEventListener("drop", (event) => {
  if (isProcessing) return;

  const file = event.dataTransfer.files[0];
  if (!file) return;

  clearResults();
  resetProgress();
  setSelectedFile(file);
});

// ===============================
// Generate File Hash
// ===============================

generateFileBtn.addEventListener("click", async () => {
  if (!selectedFile) {
    alert("Please select a file.");
    return;
  }

  try {
    clearResults();
    resetProgress();
    setProgress(2, "Preparing...");

    await startHashWorker({
      type: "file",
      file: selectedFile
    });
  } catch (error) {
    console.error(error);
    setProgress(0, "Failed");
    alert(error.message || "Failed to generate file hash.");
  }
});

// ===============================
// Text Hash
// ===============================

generateTextBtn.addEventListener("click", async () => {
  const text = document.getElementById("textInput").value.trim();

  if (text === "") {
    alert("Please enter some text.");
    return;
  }

  try {
    clearResults();
    await startHashWorker({
      type: "text",
      text
    });
  } catch (error) {
    console.error(error);
    alert(error.message || "Failed to generate text hash.");
  }
});

// ===============================
// Copy Buttons
// ===============================

document.querySelectorAll(".copy-btn").forEach((button) => {
  button.addEventListener("click", async () => {
    const target = button.dataset.copy;
    const value = document.getElementById(target).innerText;

    if (!value || value === "-") {
      alert("No hash value to copy.");
      return;
    }

    await navigator.clipboard.writeText(value);

    button.innerHTML = "✔";
    setTimeout(() => {
      button.innerHTML = '<i class="fa-regular fa-copy"></i>';
    }, 800);
  });
});

// ===============================
// Copy All
// ===============================

copyAllBtn.addEventListener("click", async () => {
  const text = `
MD5
${document.getElementById("md5Hash").innerText}

SHA-1
${document.getElementById("sha1Hash").innerText}

SHA-256
${document.getElementById("sha256Hash").innerText}

SHA-384
${document.getElementById("sha384Hash").innerText}
`;

  await navigator.clipboard.writeText(text);
  alert("Hashes copied successfully.");
});

// ===============================
// Save TXT
// ===============================

saveTxtBtn.addEventListener("click", () => {
  const report = `
File Name : ${document.getElementById("fileName").innerText}
File Access : ${document.getElementById("filePath").innerText}
File Size : ${document.getElementById("fileSize").innerText}
Modified : ${document.getElementById("fileDate").innerText}

------------------------------------

MD5
${document.getElementById("md5Hash").innerText}

------------------------------------

SHA-1
${document.getElementById("sha1Hash").innerText}

------------------------------------

SHA-256
${document.getElementById("sha256Hash").innerText}

------------------------------------

SHA-384
${document.getElementById("sha384Hash").innerText}
`;

  const blob = new Blob([report], { type: "text/plain" });
  const link = document.createElement("a");
  const objectUrl = URL.createObjectURL(blob);

  link.href = objectUrl;
  link.download = "Hash_Report.txt";
  link.click();

  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);
});

// ===============================
// Print
// ===============================

printBtn.addEventListener("click", () => {
  window.print();
});

// ===============================
// PDF
// ===============================

exportPdfBtn.addEventListener("click", () => {
  const modal = new bootstrap.Modal(document.getElementById("pdfModal"));
  modal.show();
});

document.getElementById("generatePdfBtn").addEventListener("click", () => {
  const verifiedBy = document.getElementById("verifiedBy").value.trim();
  const purpose = document.getElementById("purpose").value.trim();

  if (verifiedBy === "") {
    alert("Please enter Verified By.");
    return;
  }

  if (purpose === "") {
    alert("Please enter Purpose.");
    return;
  }

  generatePDF({
    verifiedBy,
    purpose,
    fileName: document.getElementById("fileName").innerText,
    filePath: document.getElementById("filePath").innerText,
    fileSize: document.getElementById("fileSize").innerText,
    modified: document.getElementById("fileDate").innerText,
    md5: document.getElementById("md5Hash").innerText,
    sha1: document.getElementById("sha1Hash").innerText,
    sha256: document.getElementById("sha256Hash").innerText,
    sha384: document.getElementById("sha384Hash").innerText
  });

  bootstrap.Modal
    .getInstance(document.getElementById("pdfModal"))
    .hide();
});

// ===============================
// Helpers
// ===============================

function formatBytes(bytes) {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}