package com.hact.shop.exception;

import org.springframework.http.HttpStatus;

// Ngoại lệ nghiệp vụ chuẩn hóa mã trạng thái HTTP cho tầng Service
public class NghiepVuException extends RuntimeException {
    private final HttpStatus status;

    public NghiepVuException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public static NghiepVuException badRequest(String message) {
        return new NghiepVuException(HttpStatus.BAD_REQUEST, message);
    }

    public static NghiepVuException unauthorized(String message) {
        return new NghiepVuException(HttpStatus.UNAUTHORIZED, message);
    }

    public static NghiepVuException forbidden(String message) {
        return new NghiepVuException(HttpStatus.FORBIDDEN, message);
    }

    public static NghiepVuException notFound(String message) {
        return new NghiepVuException(HttpStatus.NOT_FOUND, message);
    }

    public static NghiepVuException conflict(String message) {
        return new NghiepVuException(HttpStatus.CONFLICT, message);
    }

    public HttpStatus getStatus() {
        return status;
    }
}
