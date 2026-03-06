import { NextResponse } from "next/server";
import { getClientPromise } from "@/lib/mongodb";
import { verifyAuth } from "@/lib/auth";
import corsHeaders from "@/lib/cors";
import { ObjectId } from "mongodb";

export async function OPTIONS(req) {
  return new Response(null, {
    status: 200,
    headers: corsHeaders,
  });
}

export async function GET(req, props) {
  const params = await props.params;
  const auth = verifyAuth(req);
  if (auth.error) return auth.error;

  const user = auth.user;

  try {
    const client = await getClientPromise();
    const db = client.db("library");
    const book = await db.collection("books").findOne({ _id: new ObjectId(params.id) });
    if (!book) return NextResponse.json({ message: "Not found" }, { status: 404, headers: corsHeaders });

    if (user.role !== "ADMIN" && book.status === "DELETED") {
      return NextResponse.json({ message: "Not found" }, { status: 404, headers: corsHeaders });
    }

    return NextResponse.json(book, { status: 200, headers: corsHeaders });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500, headers: corsHeaders });
  }
}

export async function PATCH(req, props) {
  const params = await props.params;
  const auth = verifyAuth(req, "ADMIN");
  if (auth.error) return auth.error;

  try {
    const data = await req.json();
    const client = await getClientPromise();
    const db = client.db("library");

    // Remove immutable fields if any, e.g., _id
    delete data._id;

    const result = await db.collection("books").updateOne(
      { _id: new ObjectId(params.id) },
      { $set: data }
    );
    if (result.matchedCount === 0) return NextResponse.json({ message: "Not found" }, { status: 404, headers: corsHeaders });

    return NextResponse.json({ message: "Updated" }, { status: 200, headers: corsHeaders });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500, headers: corsHeaders });
  }
}

export async function DELETE(req, props) {
  const params = await props.params;
  const auth = verifyAuth(req, "ADMIN");
  if (auth.error) return auth.error;

  try {
    const client = await getClientPromise();
    const db = client.db("library");
    const result = await db.collection("books").updateOne(
      { _id: new ObjectId(params.id) },
      { $set: { status: "DELETED" } }
    );
    if (result.matchedCount === 0) return NextResponse.json({ message: "Not found" }, { status: 404, headers: corsHeaders });

    return NextResponse.json({ message: "Deleted" }, { status: 200, headers: corsHeaders });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500, headers: corsHeaders });
  }
}
