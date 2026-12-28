document.getElementById("app").href = TRUECOST_APP_URL;
document.getElementById("vault").href = TRUECOST_APP_URL + "/vault";
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  const tab = tabs[0];
  if (!tab || !/amazon\.in|flipkart\.com|croma\.com|reliancedigital\.in|vijaysales\.com|tatacliq\.com|jiomart\.com|samsung\.com|mi\.com|oneplus\.in|poorvika\.com|sangeethamobiles\.com|lg\.com|apple\.com|dell\.com|hp\.com|lenovo\.com|asus\.com|bajajelectronics\.com|haier\.com/.test(tab.url || "")) return;
  chrome.tabs.sendMessage(tab.id, { type: "truecost-status" }, (res) => {
    if (chrome.runtime.lastError || !res) return;
    if (res.product && res.title) {
      document.getElementById("msg").textContent = res.title.slice(0, 90) + (res.price ? " · ₹" + res.price.toLocaleString("en-IN") : "");
      const b = document.getElementById("open");
      b.style.display = "block";
      b.onclick = () => chrome.tabs.sendMessage(tab.id, { type: "truecost-open" }, () => window.close());
    }
  });
});
