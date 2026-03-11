import { NextRequest, NextResponse } from "next/server";

// Lấy biến môi trường từ .env.local
const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;

if (!ACCOUNT_ID || !API_TOKEN) {
  console.error("❌ CLOUDFLARE_ACCOUNT_ID hoặc CLOUDFLARE_API_TOKEN chưa được cấu hình trong .env.local");
}

export async function POST(request) {
  try {
    const { messages, model } = await request.json();

    if (!model) {
      return NextResponse.json(
        { error: "Model không được cung cấp" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/ai/run/${model}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("API Error:", response.status, errorText);
      console.error("Model used:", model);
      console.error("Account ID:", ACCOUNT_ID ? "Set" : "Not set");
      return NextResponse.json(
        { error: "Lỗi từ Cloudflare AI", details: errorText, model },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log("API Response:", JSON.stringify(data, null, 2));

    // Trích xuất nội dung trả về theo nhiều định dạng có thể có
    let result = data.result || data;
    let responseText = "";
    let reasoningText = "";

    if (typeof result === "object") {
      // Standard Cloudflare response (DeepSeek uses <think> tags in response)
      if (result.response) {
        let rawResponse = result.response;
        // Parse <think> tags from response (DeepSeek style)
        const thinkMatch = rawResponse.match(/<think\s*>([\s\S]*?)<\/think\s*>/i);
        if (thinkMatch) {
          reasoningText = thinkMatch[1].trim();
          responseText = rawResponse.replace(/<think\s*>[\s\S]*?<\/think\s*>/i, "").trim();
        } else {
          responseText = rawResponse;
        }
      }
      // OpenAI-compatible format (Qwen3, etc.)
      else if (result.choices && Array.isArray(result.choices)) {
        const firstChoice = result.choices[0];
        if (firstChoice?.message) {
          responseText = firstChoice.message.content || "";
          // Qwen3 có reasoning_content riêng
          reasoningText = firstChoice.message.reasoning_content || "";
        } else if (firstChoice?.delta?.content) {
          responseText = firstChoice.delta.content;
        } else if (firstChoice?.text) {
          responseText = firstChoice.text;
        }
      }
      // Content directly in result
      else if (result.content) {
        responseText = result.content;
      }
      // Qwen3 might return in different format
      else if (result.output) {
        responseText = typeof result.output === 'string' ? result.output : JSON.stringify(result.output);
      }
    }

    // Nếu không tìm thấy nội dung, trả về toàn bộ dữ liệu để debug
    if (!responseText && !reasoningText) {
      console.log("Unknown response format:", result);
      responseText = "⚠️ Không thể parse response. Format: " + JSON.stringify(result).slice(0, 200);
    }

    return NextResponse.json({ 
      response: responseText,
      reasoning: reasoningText 
    });
  } catch (error) {
    console.error("Server error:", error);
    return NextResponse.json(
      { error: "Có lỗi xảy ra trên máy chủ" },
      { status: 500 }
    );
  }
}