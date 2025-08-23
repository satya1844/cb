const inputMessage = document.getElementById("inputMessage");
const sendBtn = document.getElementById("sendBtn");
const chatbox = document.getElementById("chatbox");

let selectedText = "";
let selectionPopup = null;


function formatBotMessage(text) {
    // Replace markdown-style formatting with HTML
    let formatted = text
        // Bold text: **text** or __text__ -> <strong>text</strong>
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/__(.*?)__/g, '<strong>$1</strong>')
        
        // Italic text: *text* or _text_ -> <em>text</em>
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/_(.*?)_/g, '<em>$1</em>')
        
        // Code blocks: ```code``` -> <code>code</code>
        .replace(/```(.*?)```/gs, '<code class="code-block">$1</code>')
        
        // Inline code: `code` -> <code>code</code>
        .replace(/`(.*?)`/g, '<code class="inline-code">$1</code>')
        
        // Line breaks: double newlines -> paragraph breaks
        .replace(/\n\n/g, '</p><p>')
        
        // Single line breaks -> <br>
        .replace(/\n/g, '<br>')
        
        // Bullet points: - item or * item -> <li>item</li>
        .replace(/^[-*]\s+(.+)$/gm, '<li>$1</li>')
        
        // Numbers: 1. item -> <li>item</li>
        .replace(/^\d+\.\s+(.+)$/gm, '<li class="numbered">$1</li>');
    
    // Wrap in paragraph tags if not already wrapped
    if (!formatted.startsWith('<p>') && !formatted.includes('<li>')) {
        formatted = '<p>' + formatted + '</p>';
    }
    
    // Wrap list items in ul tags
    if (formatted.includes('<li>') && !formatted.includes('<li class="numbered">')) {
        formatted = formatted.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
    }
    
    // Wrap numbered list items in ol tags
    if (formatted.includes('<li class="numbered">')) {
        formatted = formatted.replace(/(<li class="numbered">.*<\/li>)/gs, '<ol>$1</ol>')
                            .replace(/class="numbered"/g, '');
    }
    
    return formatted;
}

function appendMessage(text,sender){
    const msgDiv =document.createElement("div");
    msgDiv.classList.add("message",sender);

    const textBubble=document.createElement("span");
    textBubble.classList.add("text-bubble");
    
    // Apply formatting to bot messages
    if(sender === "bot") {
        textBubble.innerHTML = formatBotMessage(text);
    } else {
        textBubble.textContent = text;
    }

    if(sender=="bot"){
        const iconImg=document.createElement("img");
        iconImg.src="logo.jpeg"
        iconImg.classList.add("bot-chat-logo");
        iconImg.alt="bot logo";
        msgDiv.appendChild(iconImg);
    }

    msgDiv.appendChild(textBubble);
    chatbox.appendChild(msgDiv);
    chatbox.scrollTop=chatbox.scrollHeight;
}



async function sendMessage(){
    const message=inputMessage.value.trim();

    if(!message) return ; 
    appendMessage(message,"user");
    inputMessage.value = '';
    sendBtn.disabled=true;


    try {
        const response = await fetch('http://127.0.0.1:8000/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message }),
        });

        if (!response.ok) throw new Error("Network response was not ok");

        const data = await response.json();
        // data.reply
        appendMessage(data.reply,"bot")

    } catch (error) {
        appendMessage('Error: Could not reach the server.','bot');
    } finally{
        sendBtn.disabled=false;
        inputMessage.focus();
    }
    

}

// event
sendBtn.addEventListener("click",sendMessage)
inputMessage.addEventListener("keypress",function (e){
    if (e.key === "Enter") sendMessage();
})

// Text selection popup functionality
function createSelectionPopup() {
    const popup = document.createElement("div");
    popup.className = "selection-popup";
    popup.innerHTML = `
        <div class="popup-content">
            <span class="popup-text">Ask follow-up</span>
            <button class="popup-btn" id="askFollowup">Ask</button>
            <button class="popup-btn popup-close" id="closePopup">✕</button>
        </div>
    `;
    document.body.appendChild(popup);
    return popup;
}

function showSelectionPopup(x, y, text) {
    hideSelectionPopup(); // Hide any existing popup
    
    selectedText = text.trim();
    if (selectedText.length < 3) return; // Don't show for very short selections
    
    selectionPopup = createSelectionPopup();
    
    // Position the popup near the selection
    const popup = selectionPopup;
    popup.style.left = Math.min(x, window.innerWidth - 250) + "px";
    popup.style.top = (y - 60) + "px";
    
    // Add event listeners
    document.getElementById("askFollowup").addEventListener("click", handleFollowupClick);
    document.getElementById("closePopup").addEventListener("click", hideSelectionPopup);
    
    // Show popup with animation
    setTimeout(() => {
        popup.classList.add("show");
    }, 10);
}

function hideSelectionPopup() {
    if (selectionPopup) {
        selectionPopup.remove();
        selectionPopup = null;
    }
}

function handleFollowupClick() {
    const followupText = `Can you explain more about: "${selectedText}"`;
    inputMessage.value = followupText;
    hideSelectionPopup();
    inputMessage.focus();
}

// Listen for text selection
document.addEventListener("mouseup", function(e) {
    setTimeout(() => {
        const selection = window.getSelection();
        const text = selection.toString();
        
        if (text.length > 2) {
            const range = selection.getRangeAt(0);
            const rect = range.getBoundingClientRect();
            const x = rect.left + (rect.width / 2);
            const y = rect.top;
            
            showSelectionPopup(x, y, text);
        } else {
            hideSelectionPopup();
        }
    }, 100);
});

// Hide popup when clicking elsewhere
document.addEventListener("click", function(e) {
    if (!e.target.closest(".selection-popup") && !window.getSelection().toString()) {
        hideSelectionPopup();
    }
});

// Hide popup when scrolling
chatbox.addEventListener("scroll", hideSelectionPopup);