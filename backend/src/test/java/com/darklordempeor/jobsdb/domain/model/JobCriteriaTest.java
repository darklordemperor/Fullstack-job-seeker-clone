package com.darklordempeor.jobsdb.domain.model;

import com.darklordempeor.jobsdb.domain.exception.DomainException;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class JobCriteriaTest {
    @Test void normalizesLiteralTextAndCurrencyAndDefaultsToNewest() {
        var criteria=new JobCriteria(" Java%_ "," Bangkok ",0,100," thb ",EmploymentType.FULL_TIME,WorkMode.REMOTE,null);
        assertThat(criteria.query()).isEqualTo("Java%_");assertThat(criteria.location()).isEqualTo("Bangkok");assertThat(criteria.currency()).isEqualTo("THB");assertThat(criteria.sort()).isEqualTo(JobSort.NEWEST);assertThat(criteria.empty()).isFalse();
        assertThat(new JobCriteria(null,null,null,null,null,null,null,null).empty()).isTrue();
    }
    @Test void rejectsInvalidRangesCurrencyAndSalarySortingWithoutCurrency() {
        assertThatThrownBy(()->new JobCriteria("x".repeat(151),"",null,null,"",null,null,null)).isInstanceOf(DomainException.class);
        assertThatThrownBy(()->new JobCriteria("","x".repeat(101),null,null,"",null,null,null)).isInstanceOf(DomainException.class);
        for(Integer[] bounds:new Integer[][]{{-1,null},{null,-1},{2,1}})
            assertThatThrownBy(()->new JobCriteria("","",bounds[0],bounds[1],"THB",null,null,null)).isInstanceOf(DomainException.class);
        assertThatThrownBy(()->new JobCriteria("","",0,null,"",null,null,null)).isInstanceOf(DomainException.class);
        assertThatThrownBy(()->new JobCriteria("","",null,null,"123",null,null,null)).isInstanceOf(DomainException.class);
        for(var sort:new JobSort[]{JobSort.SALARY_HIGH,JobSort.SALARY_LOW})
            assertThatThrownBy(()->new JobCriteria("","",null,null,"",null,null,sort)).isInstanceOf(DomainException.class);
    }
}
