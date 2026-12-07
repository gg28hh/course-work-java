package com.example.cw.exceptions;

public class UserAlreadyExistsException extends RuntimeException {

    public UserAlreadyExistsException() {
        super(ErrorMessages.USER_ALREADY_EXISTS.getMessage());
    }
}
