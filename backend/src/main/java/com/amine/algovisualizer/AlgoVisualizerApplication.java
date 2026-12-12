package com.amine.algovisualizer;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class AlgoVisualizerApplication {

    public static void main(String[] args) {
        SpringApplication.run(AlgoVisualizerApplication.class, args);
    }
}
