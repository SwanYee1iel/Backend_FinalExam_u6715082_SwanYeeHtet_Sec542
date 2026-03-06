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

export async function GET(req) {
  const auth = verifyAuth(req);
  if (auth.error) return auth.error;
  const user = auth.user;

  try {
    const client = await getClientPromise();
    const db = client.db("library");
    const query = user.role === "ADMIN" ? {} : { userId: user.id };

    // Join with books if needed, but for simplicity just return the doc
    const requests = await db.collection("borrow_requests").find(query).toArray();
    return NextResponse.json(requests, { status: 200, headers: corsHeaders });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500, headers: corsHeaders });
  }
}

export async function POST(req) {
  const auth = verifyAuth(req);
  if (auth.error) return auth.error;
  const user = auth.user;

  try {
    const { bookId, targetDate } = await req.json();
    const client = await getClientPromise();
    const db = client.db("library");

    if (!bookId || !targetDate) {
      return NextResponse.json({ message: "Missing book ID or target date" }, { status: 400, headers: corsHeaders });
    }

    let bookQuery;
    if (ObjectId.isValid(bookId) && String(new ObjectId(bookId)) === bookId) {
      bookQuery = { _id: new ObjectId(bookId), status: { $ne: "DELETED" } };
    } else {
      bookQuery = { title: bookId, status: { $ne: "DELETED" } };
    }

    const book = await db.collection("books").findOne(bookQuery);

    if (!book) {
      return NextResponse.json({ message: "No matched books found" }, { status: 404, headers: corsHeaders });
    }

    // Borrowing request must include: User ID, Created At, Target Date, Request Status
    const borrowData = {
      bookId: book.title, // store actual fetched title
      targetDate: targetDate,
      userId: user.id,
      createdAt: new Date().toISOString(),
      status: "INIT"
    };

    const result = await db.collection("borrow_requests").insertOne(borrowData);
    return NextResponse.json({ id: result.insertedId }, { status: 201, headers: corsHeaders });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500, headers: corsHeaders });
  }
}

export async function PATCH(req) {
  const auth = verifyAuth(req);
  if (auth.error) return auth.error;
  const user = auth.user;

  try {
    const data = await req.json();
    const client = await getClientPromise();
    const db = client.db("library");

    const { id, status } = data;
    if (!id || !status) return NextResponse.json({ message: "Missing id or status" }, { status: 400, headers: corsHeaders });

    const request = await db.collection("borrow_requests").findOne({ _id: new ObjectId(id) });
    if (!request) return NextResponse.json({ message: "Not found" }, { status: 404, headers: corsHeaders });

    // Validate permission
    if (user.role !== "ADMIN") {
      // User can only cancel their own request
      if (status !== "CANCEL-USER" || request.userId !== user.id) {
        return NextResponse.json({ message: "Forbidden" }, { status: 403, headers: corsHeaders });
      }
    }

    await db.collection("borrow_requests").updateOne(
      { _id: new ObjectId(id) },
      { $set: { status } }
    );
    return NextResponse.json({ message: "Updated" }, { status: 200, headers: corsHeaders });
  } catch (error) {
    return NextResponse.json({ message: "Error" }, { status: 500, headers: corsHeaders });
  }
}