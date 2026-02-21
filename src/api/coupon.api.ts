/**
 * Coupon API
 * Handles coupon validation for student payments
 */

import { apiClient } from "./client";

// ============================================
// TYPES
// ============================================

export interface ValidateCouponRequest {
  code: string;
  student_id: string;
  purchase_amount?: number;
  category?: string;
}

export interface ValidateCouponResponse {
  success: boolean;
  data: {
    valid: boolean;
    message: string;
    error?: string;
    discount_amount?: number;
    coupon?: {
      id: string;
      code: string;
      name: string;
      discount_type: "PERCENTAGE" | "FIXED_AMOUNT";
      discount_value: number;
    };
  };
}

export interface CouponData {
  couponId: string;
  code: string;
  name: string;
  discountAmount: number;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
}

// ============================================
// API FUNCTIONS
// ============================================

/**
 * Validate a coupon code for a student
 * @param data - Validation request data
 * @returns Validation result with discount info
 */
export const validateCoupon = async (data: ValidateCouponRequest): Promise<CouponData | null> => {
  const response = await apiClient.post<ValidateCouponResponse>(
    "/fahrschule/coupons/validate",
    data
  );

  const result = response.data.data;

  if (!result.valid || !result.coupon || !result.discount_amount) {
    // Throw with the server error message for display
    throw new Error(result.message || result.error || "Coupon is not valid");
  }

  return {
    couponId: result.coupon.id,
    code: result.coupon.code,
    name: result.coupon.name,
    discountAmount: result.discount_amount,
    discountType: result.coupon.discount_type,
    discountValue: result.coupon.discount_value,
  };
};

// ============================================
// EXPORT API OBJECT
// ============================================

export const couponApi = {
  validateCoupon,
};

export default couponApi;
