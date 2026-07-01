const { jsPDF } = window.jspdf;

function generateUUID() {

    return crypto.randomUUID();

}

function currentDateTime() {

    return new Date().toLocaleString();

}


function generatePDF(data) {

    const doc = new jsPDF({

        orientation: "portrait",

        unit: "mm",

        format: "a4"

    });

    let y = 15;

    function line(text = "") {

        doc.text(text, 15, y);

        y += 5;

    }

    // =====================================================

    doc.setFont("courier", "bold");

    doc.setFontSize(11);

    line("================================================================================");

    line("");

    doc.setFontSize(16);

    doc.text("XYZ HASH GENERATOR", 70, y);

    y += 10;

    doc.setFontSize(14);

    doc.text("CRYPTOGRAPHIC HASH REPORT", 55, y);

    y += 8;

    doc.setFontSize(11);

    line("================================================================================");

    line("");

    // =====================================================

    doc.setFont("courier", "bold");

    line("REPORT INFORMATION");

    line("");

    doc.setFont("courier", "normal");

    line("Report ID      : " + generateUUID());

    line("Generated On   : " + currentDateTime());

    line("Verified By    : " + data.verifiedBy);

    line("Purpose        : " + data.purpose);

    line("");

    line("--------------------------------------------------------------------------------");

    line("");

    // =====================================================

    doc.setFont("courier", "bold");

    line("FILE INFORMATION");

    line("");

    doc.setFont("courier", "normal");

    line("File Name      : " + data.fileName);

    line("File Size      : " + data.fileSize);


    line("");

    line("--------------------------------------------------------------------------------");

    line("");

    // =====================================================

    doc.setFont("courier", "bold");

    line("HASH RESULTS");

    line("");

    doc.setFont("courier", "normal");

    [
    { title: "MD5", value: data.md5 },
    { title: "SHA-1", value: data.sha1 },
    { title: "SHA-256", value: data.sha256 },
    { title: "SHA-384", value: data.sha384 }

].forEach((hash, index) => {

    // Don't print dots before the first algorithm
    if (index !== 0) {
        line("................................................................................");
        line("");
    }

    doc.setFont("courier", "bold");
    line(hash.title);

    doc.setFont("courier", "normal");

    const parts = hash.value.match(/.{1,48}/g) || [];

    parts.forEach(part => {

        line(part);

    });

    line("");

});

    line("--------------------------------------------------------------------------------");

    line("");

    doc.setFont("courier", "bold");
    line("SUMMARY");
    line("");

    doc.setFont("courier", "normal");

    const algorithms = [
        data.md5,
        data.sha1,
        data.sha256,
        data.sha384
    ].filter(Boolean).length;

    line("Algorithms Generated : " + algorithms);
    line("Status               : SUCCESSFUL");

    line("");

    line("Generated On : " + currentDateTime());

    line("");

    line("================================================================================");

    doc.save("Hash_Report.pdf");

}