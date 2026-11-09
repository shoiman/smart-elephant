package com.smartelephant.service;

import com.smartelephant.exception.ResourceNotFoundException;
import com.smartelephant.model.dto.ChildResponse;
import com.smartelephant.model.entity.Child;
import com.smartelephant.repository.ChildRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * Service for child profiles.
 * Creating, editing and listing profiles of the logged-in parent comes with the auth step.
 * Logs contain only ids, never names (privacy).
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ChildService {

    private final ChildRepository childRepository;

    /**
     * Get a child by ID
     */
    public ChildResponse getChildById(Long id) {
        Child child = childRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Child not found: " + id));
        return toResponse(child);
    }

    static ChildResponse toResponse(Child child) {
        return ChildResponse.builder()
                .id(child.getId())
                .name(child.getName())
                .avatar(child.getAvatar())
                .birthYear(child.getBirthYear())
                .birthMonth(child.getBirthMonth())
                .language(child.getLanguage())
                .answerLevel(child.getAnswerLevel().getCode())
                .guest(child.isGuest())
                .createdAt(child.getCreatedAt())
                .build();
    }
}
