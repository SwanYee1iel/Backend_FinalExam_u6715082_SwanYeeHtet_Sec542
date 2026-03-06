import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import corsHeaders from "./cors";

const JWT_SECRET = process.env.JWT_SECRET || "mydefaulyjwtsecret";

export function verifyAuth(req, requiredRole = null) {
    const token = req.cookies.get("token")?.value;
    if (!token) {
        return { error: NextResponse.json({ message: "Unauthorized: no token" }, { status: 401, headers: corsHeaders }) };
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        if (requiredRole && decoded.role !== requiredRole) {
            if (requiredRole === 'ADMIN') { // admin can do everything, if required is ADMIN but user is USER, fail
                return { error: NextResponse.json({ message: "Forbidden" }, { status: 403, headers: corsHeaders }) };
            }
        }
        return { user: decoded };
    } catch (err) {
        console.error("JWT verify error:", err.message);
        return { error: NextResponse.json({ message: "Unauthorized: " + err.message }, { status: 401, headers: corsHeaders }) };
    }
}
