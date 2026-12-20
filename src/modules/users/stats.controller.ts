import { Response } from "express";

import User from "./user.model";
import Donation from "../donations/donation.model";
import Funding from "../fundings/funding.model";

import { AuthRequest } from "../../middlewares/auth.middleware";

export const getDashboardStats = async (
req: AuthRequest,
res: Response
) => {
try {
const [
totalUsers,
totalDonors,
totalVolunteers,
totalDonationRequests,
pendingRequests,
inProgressRequests,
completedRequests,
canceledRequests,
fundingResult,
] = await Promise.all([
User.countDocuments(),

  User.countDocuments({ role: "donor" }),

  User.countDocuments({ role: "volunteer" }),

  Donation.countDocuments(),

  Donation.countDocuments({ status: "pending" }),

  Donation.countDocuments({ status: "inprogress" }),

  Donation.countDocuments({ status: "done" }),

  Donation.countDocuments({ status: "canceled" }),

  Funding.aggregate([
    {
      $match: {
        paymentStatus: "paid",
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: "$amount" },
      },
    },
  ]),
]);

const totalFunding = fundingResult[0]?.total || 0;

return res.status(200).json({
  success: true,
  message: "Dashboard statistics retrieved successfully.",

  data: {
    totalUsers,
    totalDonors,
    totalVolunteers,
    totalDonationRequests,
    pendingRequests,
    inProgressRequests,
    completedRequests,
    canceledRequests,
    totalFunding,
    currency: "BDT",
  },
});

} catch (error) {
console.error("Dashboard stats error:", error);

return res.status(500).json({
  success: false,
  message: "Internal server error.",
});

}
};

const DHAKA_TIME_ZONE = "Asia/Dhaka";
const DHAKA_UTC_OFFSET_MS = 6 * 60 * 60 * 1000;

type TrendUnit = "day" | "week" | "month";

const getDhakaDateParts = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: DHAKA_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);

  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);

  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
  };
};

const getDhakaMidnight = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day) - DHAKA_UTC_OFFSET_MS);

const buildTrendSeries = (
  buckets: Array<{ _id: Date; count: number }>,
  start: Date,
  length: number,
  unit: TrendUnit
) => {
  const counts = new Map(
    buckets.map((bucket) => [new Date(bucket._id).getTime(), bucket.count])
  );

  return Array.from({ length }, (_, index) => {
    let date: Date;

    if (unit === "month") {
      const startParts = getDhakaDateParts(start);
      date = getDhakaMidnight(startParts.year, startParts.month + index, 1);
    } else {
      const interval = unit === "week" ? 7 : 1;
      date = new Date(start.getTime() + index * interval * 24 * 60 * 60 * 1000);
    }

    const label = new Intl.DateTimeFormat("en-US", {
      timeZone: DHAKA_TIME_ZONE,
      month: "short",
      ...(unit === "month" ? {} : { day: "numeric" as const }),
    }).format(date);

    return {
      date: date.toISOString(),
      label,
      count: counts.get(date.getTime()) ?? 0,
    };
  });
};

const getDonationBuckets = async (start: Date, unit: TrendUnit) => {
  return Donation.aggregate([
    { $match: { createdAt: { $gte: start } } },
    {
      $group: {
        _id: {
          $dateTrunc: {
            date: "$createdAt",
            unit,
            timezone: DHAKA_TIME_ZONE,
            ...(unit === "week" ? { startOfWeek: "Monday" } : {}),
          },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);
};

export const getDonationRequestTrends = async (
  _req: AuthRequest,
  res: Response
) => {
  try {
    const now = new Date();
    const { year, month, day } = getDhakaDateParts(now);
    const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    const daysSinceMonday = (dayOfWeek + 6) % 7;

    // Daily: the latest 7 calendar days, including today.
    const dailyStart = getDhakaMidnight(year, month, day - 6);

    // Weekly: the latest 8 Monday-to-Sunday weeks, including this week.
    const currentWeekStart = getDhakaMidnight(year, month, day - daysSinceMonday);
    const weeklyStart = new Date(currentWeekStart.getTime() - 7 * 7 * 24 * 60 * 60 * 1000);

    // Monthly: the latest 12 calendar months, including this month.
    const monthlyStart = getDhakaMidnight(year, month - 11, 1);

    const [dailyBuckets, weeklyBuckets, monthlyBuckets] = await Promise.all([
      getDonationBuckets(dailyStart, "day"),
      getDonationBuckets(weeklyStart, "week"),
      getDonationBuckets(monthlyStart, "month"),
    ]);

    return res.status(200).json({
      success: true,
      message: "Donation request trends retrieved successfully.",
      data: {
        daily: buildTrendSeries(dailyBuckets, dailyStart, 7, "day"),
        weekly: buildTrendSeries(weeklyBuckets, weeklyStart, 8, "week"),
        monthly: buildTrendSeries(monthlyBuckets, monthlyStart, 12, "month"),
      },
    });
  } catch (error) {
    console.error("Donation request trends error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve donation request trends.",
    });
  }
};
