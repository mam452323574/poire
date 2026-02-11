// Simplified test reproducing formatter logic without npm dependencies

function formatTest(text) {
    if (!text) return '';

    let formatted = text;

    // 3. Détection des stickers Risibank
    const urlRegex = /(?<!src=['"])(https?:\/\/risibank\.fr\/[^\s"<>]+?\.(?:png|jpg|jpeg|gif|webp))/gi;
    formatted = formatted.replace(urlRegex, '<img src="$1" alt="Sticker" class="sticker" loading="lazy" />');

    // 3.5 Auto-Media Embedder & Linkifier
    let embedFound = false;
    // First, normalize &nbsp; HTML entities to actual non-breaking space character
    formatted = formatted.replace(/&nbsp;/g, '\u00A0');
    // Regex captures URLs preceded by: start of line, whitespace, >, or non-breaking space
    // Skip URLs already in attributes via negative lookbehind for =" or ='
    const linkRegex = /(?<!=['"])(^|[\s\u00A0>])(https?:\/\/[^\s\u00A0"<>]+)/g;

    formatted = formatted.replace(linkRegex, (match, prefix, url) => {
        // Helper to check domains
        const isVocaroo = /(?:vocaroo\.com|voca\.ro)\/([a-zA-Z0-9]+)/.exec(url);

        const linkHtml = `<a href="${url}" target="_blank" rel="noopener noreferrer" class="auto-link">${url}</a>`;

        if (!embedFound && isVocaroo) {
            embedFound = true;
            return `${prefix}${linkHtml}<br><iframe width="300" height="60" src="https://vocaroo.com/embed/${isVocaroo[1]}?autoplay=0" frameborder="0" title="Vocaroo Audio"></iframe>`;
        }

        // Default: Linkify
        return `${prefix}<a href="${url}" target="_blank" rel="noopener noreferrer" class="auto-link">${url}</a>`;
    });

    return formatted;
}

// Test case 1: URL + sticker URL (raw text, no img tag yet)
const input1 = '&nbsp;https://vocaroo.com/1abwm4wWpPRv https://risibank.fr/cache/medias/0/42/4208/420883/full.png&nbsp;';
console.log("=== Test 1: URL + sticker URL (raw) ===");
console.log("Input:", input1);
const output1 = formatTest(input1);
console.log("Output:", output1);
console.log("✓ Vocaroo embedded:", output1.includes('vocaroo.com/embed'));

// Test case 2: Already has img tag (content that was already processed once?)
const input2 = '&nbsp;https://vocaroo.com/1abwm4wWpPRv <img src="https://risibank.fr/cache/medias/0/42/4208/420883/full.png" class="sticker" alt="Sticker">&nbsp;';
console.log("\n=== Test 2: URL + img tag already present ===");
console.log("Input:", input2);
const output2 = formatTest(input2);
console.log("Output:", output2);
console.log("✓ Vocaroo embedded:", output2.includes('vocaroo.com/embed'));

// Test case 3: just Vocaroo with nbsp
const input3 = '&nbsp;https://vocaroo.com/1abwm4wWpPRv&nbsp;';
console.log("\n=== Test 3: Just Vocaroo with nbsp ===");
console.log("Input:", input3);
const output3 = formatTest(input3);
console.log("Output:", output3);
console.log("✓ Vocaroo embedded:", output3.includes('vocaroo.com/embed'));
