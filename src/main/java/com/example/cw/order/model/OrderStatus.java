package com.example.cw.order.model;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Order lifecycle status.")
public enum OrderStatus {
    PENDING,
    CONFIRMED,
    SHIPPED,
    DELIVERED,
    CANCELLED
}