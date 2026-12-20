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