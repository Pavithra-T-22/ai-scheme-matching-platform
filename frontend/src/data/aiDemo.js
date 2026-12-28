export const AI_WELCOME_MESSAGES = {
  en: 'Hello! I am StartupGrowth AI. Ask me about scheme eligibility, required documents, loan amounts or repayment terms. I answer only from uploaded official scheme documents and show the sources. I do not accept or process government loan applications.',
  ta: 'வணக்கம்! நான் StartupGrowth AI. திட்டத் தகுதி, தேவையான ஆவணங்கள், கடன் தொகை அல்லது திருப்பிச் செலுத்தும் விதிமுறைகள் பற்றி கேளுங்கள். பதிவேற்றப்பட்ட அதிகாரப்பூர்வ திட்ட ஆவணங்களிலிருந்து மட்டுமே பதிலளிப்பேன். அரசு கடன் விண்ணப்பங்களை நான் ஏற்கவோ செயல்படுத்தவோ மாட்டேன்.',
  hi: 'नमस्ते! मैं StartupGrowth AI हूँ। योजना की पात्रता, आवश्यक दस्तावेज़, ऋण राशि या पुनर्भुगतान की शर्तों के बारे में पूछें। मैं केवल अपलोड किए गए आधिकारिक योजना दस्तावेज़ों से उत्तर देता हूँ और स्रोत दिखाता हूँ। सरकारी ऋण आवेदन मैं स्वीकार या संसाधित नहीं करता।',
};

export const AI_SUGGESTED_QUESTIONS = {
  en: [
    'What documents are required for this scheme?',
    'Explain the eligibility rules for this scheme.',
    'What are the loan amount and repayment terms?',
    'Which official scheme supports new entrepreneurs?',
  ],
  ta: [
    'இந்தத் திட்டத்திற்கு என்ன ஆவணங்கள் தேவை?',
    'இந்தத் திட்டத்திற்கான தகுதி விதிகளை விளக்குங்கள்.',
    'கடன் தொகை மற்றும் திருப்பிச் செலுத்தும் விதிமுறைகள் என்ன?',
    'புதிய தொழில்முனைவோருக்கு உதவும் அதிகாரப்பூர்வ திட்டம் எது?',
  ],
  hi: [
    'इस योजना के लिए कौन से दस्तावेज़ आवश्यक हैं?',
    'इस योजना की पात्रता के नियम समझाइए।',
    'ऋण राशि और पुनर्भुगतान की शर्तें क्या हैं?',
    'नए उद्यमियों के लिए कौन सी आधिकारिक योजना सहायक है?',
  ],
};

export const AI_CHAT_COPY = {
  en: {
    answerLanguage: 'Answer language',
    officialOnly: 'Official documents only',
    placeholder: 'Ask about schemes, eligibility, documents or repayment',
    send: 'Send',
    loading: 'Searching official documents...',
    sourcesLabel: 'Official sources',
    pagesLabel: 'Page',
    groundedTag: 'Based on uploaded official documents',
    unverifiedTag: 'Not verified from official documents',
    errorTag: 'Service error',
    footer:
      'Answers use uploaded official scheme documents only. If the documents do not cover a question, the assistant says the information cannot be verified. StartupGrowth does not accept or process government loan applications.',
  },
  ta: {
    answerLanguage: 'பதில் மொழி',
    officialOnly: 'அதிகாரப்பூர்வ ஆவணங்கள் மட்டும்',
    placeholder: 'திட்டங்கள், தகுதி, ஆவணங்கள் அல்லது திருப்பிச் செலுத்துதல் பற்றி கேளுங்கள்',
    send: 'அனுப்பு',
    loading: 'அதிகாரப்பூர்வ ஆவணங்களைத் தேடுகிறது...',
    sourcesLabel: 'அதிகாரப்பூர்வ ஆதாரங்கள்',
    pagesLabel: 'பக்கம்',
    groundedTag: 'பதிவேற்றப்பட்ட அதிகாரப்பூர்வ ஆவணங்களின் அடிப்படையில்',
    unverifiedTag: 'அதிகாரப்பூர்வ ஆவணங்களிலிருந்து உறுதிப்படுத்தப்படவில்லை',
    errorTag: 'சேவை பிழை',
    footer:
      'பதிவேற்றப்பட்ட அதிகாரப்பூர்வ திட்ட ஆவணங்களை மட்டுமே பதில்கள் பயன்படுத்துகின்றன. ஆவணங்களில் தகவல் இல்லையென்றால், உறுதிப்படுத்த முடியாது என்று தெரிவிக்கப்படும். StartupGrowth அரசு கடன் விண்ணப்பங்களை ஏற்கவோ செயல்படுத்தவோ மாட்டேன்.',
  },
  hi: {
    answerLanguage: 'उत्तर की भाषा',
    officialOnly: 'केवल आधिकारिक दस्तावेज़',
    placeholder: 'योजनाओं, पात्रता, दस्तावेज़ों या पुनर्भुगतान के बारे में पूछें',
    send: 'भेजें',
    loading: 'आधिकारिक दस्तावेज़ खोज रहे हैं...',
    sourcesLabel: 'आधिकारिक स्रोत',
    pagesLabel: 'पृष्ठ',
    groundedTag: 'अपलोड किए गए आधिकारिक दस्तावेज़ों के आधार पर',
    unverifiedTag: 'आधिकारिक दस्तावेज़ों से सत्यापित नहीं',
    errorTag: 'सेवा त्रुटि',
    footer:
      'उत्तर केवल अपलोड किए गए आधिकारिक योजना दस्तावेज़ों का उपयोग करते हैं। दस्तावेज़ों में जानकारी न होने पर सहायक कहता है कि पुष्टि नहीं की जा सकती। StartupGrowth सरकारी ऋण आवेदन स्वीकार या संसाधित नहीं करता।',
  },
};

export function getWelcomeMessage(language = 'en') {
  return AI_WELCOME_MESSAGES[language] ?? AI_WELCOME_MESSAGES.en;
}

export function getSuggestedQuestions(language = 'en') {
  return AI_SUGGESTED_QUESTIONS[language] ?? AI_SUGGESTED_QUESTIONS.en;
}

export function getChatCopy(language = 'en') {
  return AI_CHAT_COPY[language] ?? AI_CHAT_COPY.en;
}
