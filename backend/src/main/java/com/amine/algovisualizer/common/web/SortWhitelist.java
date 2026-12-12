package com.amine.algovisualizer.common.web;

import com.amine.algovisualizer.common.exception.InvalidRequestException;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/**
 * Spring Data accepts any entity path in {@code ?sort=}, including nested ones such as
 * {@code user.passwordHash}: sorting on a hidden column leaks information about it.
 * Every endpoint therefore declares the properties it allows.
 */
public final class SortWhitelist {

    private SortWhitelist() {
    }

    public static Pageable restrict(Pageable pageable, String... allowedProperties) {
        Set<String> allowed = Set.of(allowedProperties);
        for (Sort.Order order : pageable.getSort()) {
            if (!allowed.contains(order.getProperty())) {
                throw new InvalidRequestException("sort", "unsupported property '" + order.getProperty()
                        + "', allowed: " + String.join(", ", new TreeSet<>(allowed)));
            }
        }
        return pageable;
    }
}
