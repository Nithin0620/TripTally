import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import {
  authenticateUser,
  badRequestResponse,
  forbiddenResponse,
  serverErrorResponse,
  unauthorizedResponse,
} from "@/middleware/auth";
import { checkTripViewAccess } from "@/middleware/role";
import { ChatMessage, UserContext } from "@/types";
import { createNotification } from "@/services/notification.service";

const MESSAGE_SELECT = "id, trip_id, user_id, content, created_at, users(id, name, profile_image)";

function normalizeMessage(row: any): ChatMessage {
  const relatedUser = Array.isArray(row.users) ? row.users[0] : row.users;
  return {
    id: row.id,
    trip_id: row.trip_id,
    user_id: row.user_id,
    content: row.content,
    created_at: row.created_at,
    user: relatedUser
      ? {
          id: relatedUser.id,
          name: relatedUser.name,
          profile_image: relatedUser.profile_image,
        }
      : undefined,
  };
}

type AccessResult =
  | { error: NextResponse; user?: undefined }
  | { error?: undefined; user: UserContext };

async function requireTripMember(
  request: NextRequest,
  tripId: string
): Promise<AccessResult> {
  const auth = await authenticateUser(request);
  if (!auth.authenticated || !auth.user) {
    return { error: unauthorizedResponse("Unauthorized") };
  }

  const { hasAccess } = await checkTripViewAccess(auth.user.userId, tripId);
  if (!hasAccess) {
    return { error: forbiddenResponse("You are not a member of this trip") };
  }

  return { user: auth.user };
}

export async function GET(
  request: NextRequest,
  context: { params: { tripId: string } }
) {
  try {
    const { tripId } = context.params;
    const access = await requireTripMember(request, tripId);
    if (access.error) return access.error;

    const { data, error } = await supabaseAdmin
      .from("trip_messages")
      .select(MESSAGE_SELECT)
      .eq("trip_id", tripId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) return serverErrorResponse(error.message);

    const messages = (data || []).map(normalizeMessage).reverse();
    return NextResponse.json({ messages });
  } catch {
    return serverErrorResponse("Failed to load messages");
  }
}

async function notifyMentions(
  tripId: string,
  senderId: string,
  content: string,
  messageId: string
) {
  try {
    const [{ data: members }, { data: trip }, { data: sender }] = await Promise.all([
      supabaseAdmin
        .from("trip_members")
        .select("user_id, users(id, name, email)")
        .eq("trip_id", tripId),
      supabaseAdmin.from("trips").select("title").eq("id", tripId).single(),
      supabaseAdmin.from("users").select("name, email").eq("id", senderId).single(),
    ]);

    if (!members?.length) return;

    const senderName = sender?.name || sender?.email || "A trip member";
    const tripTitle = trip?.title || "your trip";
    const lowerContent = content.toLowerCase();
    const excerpt = content.length > 120 ? `${content.slice(0, 117)}...` : content;
    const mentionedUserIds = new Set<string>();

    for (const member of members) {
      if (member.user_id === senderId) continue;

      const relatedUser = Array.isArray(member.users) ? member.users[0] : member.users;
      const user = relatedUser as { name?: string; email?: string } | null;
      if (!user) continue;

      const tokens = new Set(
        [
          user.name,
          user.email,
          user.email?.split("@")[0],
          user.name?.split(" ")[0],
        ]
          .filter((token): token is string => Boolean(token && token.trim()))
          .map((token) => token.trim().toLowerCase())
      );

      const isMentioned = Array.from(tokens).some((token) => {
        const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`@${escaped}(?=\\s|[.,!?]|$)`, "i").test(lowerContent);
      });

      if (isMentioned && !mentionedUserIds.has(member.user_id)) {
        mentionedUserIds.add(member.user_id);
        const { error: notificationError } = await createNotification(member.user_id, {
          type: "chat_mention",
          title: "You were mentioned in trip chat",
          message: `${senderName} mentioned you in ${tripTitle}: "${excerpt}"`,
          trip_id: tripId,
          data: { messageId },
        });

        if (notificationError) {
          console.warn("Chat mention notification failed:", notificationError);
        }
      }
    }
  } catch (mentionError) {
    console.warn("Failed to process chat mentions:", mentionError);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: { tripId: string } }
) {
  try {
    const { tripId } = context.params;
    const access = await requireTripMember(request, tripId);
    if (access.error) return access.error;

    const body = await request.json();
    const content = typeof body?.content === "string" ? body.content.trim() : "";

    if (!content || content.length > 2000) {
      return badRequestResponse("Message must be between 1 and 2000 characters");
    }

    const { data, error } = await supabaseAdmin
      .from("trip_messages")
      .insert({
        trip_id: tripId,
        user_id: access.user.userId,
        content,
      })
      .select(MESSAGE_SELECT)
      .single();

    if (error) return serverErrorResponse(error.message);

    void notifyMentions(tripId, access.user.userId, content, data.id);

    return NextResponse.json({ message: normalizeMessage(data) });
  } catch {
    return serverErrorResponse("Failed to send message");
  }
}
