// REFERENCE: This file is provided as a user registration example.
// Students must implement authentication and role-based logic as required in the exam.
import corsHeaders from "@/lib/cors";
import { getClientPromise } from "@/lib/mongodb";
import { NextResponse } from "next/server";

export async function OPTIONS(req) {
  return new Response(null, {
    status: 200,
    headers: corsHeaders,
  });
}

import { verifyAuth } from "@/lib/auth";

export async function GET(req) {
  const auth = verifyAuth(req);
  if (auth.error) return auth.error;
  const user = auth.user;

  try {
    const client = await getClientPromise();
    const db = client.db("library");
    const email = user.email;
    const profile = await db.collection("users").findOne({ email }, { projection: { password: 0 } });
    return NextResponse.json(profile, {
      headers: corsHeaders
    });
  }
  catch (error) {
    return NextResponse.json(error.toString(), {
      headers: corsHeaders
    })
  }
}