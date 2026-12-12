package com.amine.algovisualizer.user;

import com.amine.algovisualizer.user.dto.UserResponse;
import org.mapstruct.Mapper;

@Mapper
public interface UserMapper {

    UserResponse toResponse(User user);
}
