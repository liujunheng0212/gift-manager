import type { JSX } from "react";

const statusConfig: Record<
  string,
  { label: string; className: string; icon?: string }
> = {
  pending_approval: {
    label: "待审批",
    className:
      "bg-yellow-50 text-yellow-700 ring-yellow-600/20 dark:bg-yellow-900/20 dark:text-yellow-400",
  },
  pending: {
    label: "待审批",
    className:
      "bg-yellow-50 text-yellow-700 ring-yellow-600/20 dark:bg-yellow-900/20 dark:text-yellow-400",
  },
  approved: {
    label: "已通过",
    className:
      "bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-900/20 dark:text-green-400",
  },
  rejected: {
    label: "已拒绝",
    className:
      "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-900/20 dark:text-red-400",
  },
  issued: {
    label: "已发放",
    className:
      "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-900/20 dark:text-blue-400",
  },
  completed: {
    label: "已完成",
    className:
      "bg-purple-50 text-purple-700 ring-purple-600/20 dark:bg-purple-900/20 dark:text-purple-400",
  },
  voided: {
    label: "已作废",
    className:
      "bg-gray-50 text-gray-700 ring-gray-600/20 dark:bg-gray-900/20 dark:text-gray-400",
  },
  distributed: {
    label: "已发放",
    className:
      "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-900/20 dark:text-blue-400",
  },
  received: {
    label: "已完成",
    className:
      "bg-purple-50 text-purple-700 ring-purple-600/20 dark:bg-purple-900/20 dark:text-purple-400",
  },
  cancelled: {
    label: "已作废",
    className:
      "bg-gray-50 text-gray-700 ring-gray-600/20 dark:bg-gray-900/20 dark:text-gray-400",
  },
  draft: {
    label: "草稿",
    className:
      "bg-gray-50 text-gray-700 ring-gray-600/20 dark:bg-gray-900/20 dark:text-gray-400",
  },
};

type StatusBadgeProps = {
  status: string;
  className?: string;
};

export default function StatusBadge({ status, className = "" }: StatusBadgeProps): JSX.Element {
  const config = statusConfig[status] ?? {
    label: status,
    className:
      "bg-gray-50 text-gray-700 ring-gray-600/20 dark:bg-gray-900/20 dark:text-gray-400",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${config.className} ${className}`}
    >
      {config.label}
    </span>
  );
}
