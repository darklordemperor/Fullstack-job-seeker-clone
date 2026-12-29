package com.darklordempeor.jobsdb;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@org.springframework.scheduling.annotation.EnableScheduling
public class JobsdbApplication {

	public static void main(String[] args) {
		SpringApplication.run(JobsdbApplication.class, args);
	}

}
