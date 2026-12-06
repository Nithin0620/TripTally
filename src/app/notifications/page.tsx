'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import { Notification } from '@/types';

function getNotificationIcon(type: Notification['type']) {
  switch (type) {
    case 'trip_invite':
      return '✈️';
    case 'expense_added':
      return '💰';
    case 'activity_added':
      return '🎯';
    case 'settlement_updated':
      return '🤝';
    case 'payment_reminder':
      return '⏰';
    case 'member_joined':
      return '👋';
    case 'trip_updated':
      return '🗺️';
    case 'chat_mention':
      return '💬';
    case 'rating_received':
      return '⭐';
    default:
      return '🔔';
  }
}

function getNotificationHref(notification: Notification) {
  if (typeof notification.data?.url === 'string') {
    return notification.data.url;
  }
  if (notification.trip_id) {
    return `/trips/${notification.trip_id}`;
  }
  return '/notifications';
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [marking, setMarking] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/notifications?limit=100', {
        credentials: 'include',
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data?.error || 'Failed to load notifications');
      } else {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
      setError('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markAsRead = async (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === notificationId ? { ...notification, read: true } : notification
      )
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ notificationId }),
    });
  };

  const markAllAsRead = async () => {
    setMarking(true);
    const response = await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ markAll: true }),
    });
    setMarking(false);

    if (response.ok) {
      setNotifications((prev) => prev.map((notification) => ({ ...notification, read: true })));
      setUnreadCount(0);
    }
  };

  const visibleNotifications =
    filter === 'unread'
      ? notifications.filter((notification) => !notification.read)
      : notifications;

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col justify-between gap-4 border-b border-brand-ink/10 pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-brand-orange/25 bg-brand-orange/10 px-3 py-1 text-[11px] font-bold text-brand-accent-hover">
            <Bell className="h-3.5 w-3.5" />
            <span>{unreadCount} unread</span>
          </div>
          <h1 className="font-serif-display text-3xl text-brand-ink sm:text-4xl">Notifications</h1>
          <p className="mt-1 text-sm text-brand-muted">
            Trip invites, expenses, mentions, and updates in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-brand-ink/10 bg-brand-bg-soft/70 p-1 text-xs font-semibold">
            {(['all', 'unread'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                className={`rounded-lg px-3 py-1.5 capitalize transition ${
                  filter === option
                    ? 'bg-white text-brand-ink shadow-neu-sm'
                    : 'text-brand-muted hover:text-brand-ink'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="secondary"
              onClick={() => void markAllAsRead()}
              disabled={marking}
              className="gap-1.5 px-3 py-2 text-xs"
            >
              {marking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCheck className="h-3.5 w-3.5" />
              )}
              <span>Mark all read</span>
            </Button>
          )}
        </div>
      </header>

      {loading ? (
        <div className="flex items-center justify-center rounded-3xl border border-brand-ink/10 bg-white/80 py-20 text-sm font-medium text-brand-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-orange" />
          Loading notifications...
        </div>
      ) : error ? (
        <ErrorState
          title="Notifications unavailable"
          message={error}
          onRetry={() => void loadNotifications()}
        />
      ) : visibleNotifications.length === 0 ? (
        <EmptyState
          title={filter === 'unread' ? 'You are all caught up' : 'No notifications yet'}
          description={
            filter === 'unread'
              ? 'New trip updates and mentions will appear here.'
              : 'Invite teammates, add an expense, or chat in a trip to get started.'
          }
          actionLabel="Go to dashboard"
          actionHref="/dashboard"
        />
      ) : (
        <div className="space-y-2.5">
          {visibleNotifications.map((notification) => (
            <Link
              key={notification.id}
              href={getNotificationHref(notification)}
              onClick={() => {
                if (!notification.read) {
                  void markAsRead(notification.id);
                }
              }}
              className={`flex gap-4 rounded-2xl border p-4 shadow-neu-sm transition-all hover:-translate-y-0.5 hover:shadow-neu ${
                notification.read
                  ? 'border-brand-ink/10 bg-white/90'
                  : 'border-brand-orange/25 bg-brand-orange/5'
              }`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-bg-mid text-lg">
                {getNotificationIcon(notification.type)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <p
                    className={`text-sm ${
                      notification.read ? 'font-semibold text-brand-muted' : 'font-bold text-brand-ink'
                    }`}
                  >
                    {notification.title}
                  </p>
                  {!notification.read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-orange" />
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-brand-muted">
                  {notification.message}
                </p>
                <p className="mt-2 text-[10px] font-medium text-brand-light">
                  {new Date(notification.created_at).toLocaleString(undefined, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
