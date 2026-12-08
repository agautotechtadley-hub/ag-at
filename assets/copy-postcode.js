const postcode = document.getElementById('garage-postcode').textContent.trim();
const copyPostcode = document.getElementById('copy-postcode');
const postcodeFeedback = document.getElementById('postcode-feedback');

copyPostcode.hidden = false;
copyPostcode.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(postcode);
    postcodeFeedback.textContent = 'Copied ✓';
  } catch {
    postcodeFeedback.textContent = `Select and copy the postcode above: ${postcode}`;
  }
});
