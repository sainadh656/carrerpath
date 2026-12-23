const { GoogleGenerativeAI } = require("@google/generative-ai");

// 🔴 TEMP DIRECT KEY (just for test)
const genAI = new GoogleGenerativeAI("AIzaSyDNiIAsWcq40kSNsPUWEptJlWy8aHbQTrE");

async function test() {
  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-flash-latest",
    });

    const result = await model.generateContent("Hello");
    console.log(result.response.text());
  } catch (err) {
    console.error(err.message);
  }
}

test();