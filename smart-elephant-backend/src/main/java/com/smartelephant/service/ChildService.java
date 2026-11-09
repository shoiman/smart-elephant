package com.smartelephant.service;

import com.smartelephant.exception.ApiException;
import com.smartelephant.exception.ErrorCode;
import com.smartelephant.exception.ResourceNotFoundException;
import com.smartelephant.model.dto.ChildResponse;
import com.smartelephant.model.entity.Child;
import com.smartelephant.model.enums.Avatar;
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

    /**
     * Throws 409 AVATAR_TAKEN when a sibling already has this avatar.
     * The unique index ux_children_parent_avatar still guards against two requests at the same moment.
     *
     * @param editedChildId the child being edited (its own avatar is not "taken"); null when creating
     */
    void ensureAvatarFree(Long parentId, Avatar avatar, Long editedChildId) {
        boolean taken = editedChildId == null
                ? childRepository.existsByParentIdAndAvatar(parentId, avatar)
                : childRepository.existsByParentIdAndAvatarAndIdNot(parentId, avatar, editedChildId);
        if (taken) {
            throw new ApiException(ErrorCode.AVATAR_TAKEN,
                    "Avatar " + avatar.getCode() + " is already used in family " + parentId);
        }
    }

    static ChildResponse toResponse(Child child) {
        return ChildResponse.builder()
                .id(child.getId())
                .name(child.getName())
                .avatar(child.getAvatar() == null ? null : child.getAvatar().getCode())
                .birthYear(child.getBirthYear())
                .birthMonth(child.getBirthMonth())
                .language(child.getLanguage())
                .answerLevel(child.getAnswerLevel().getCode())
                .guest(child.isGuest())
                .createdAt(child.getCreatedAt())
                .build();
    }
}
