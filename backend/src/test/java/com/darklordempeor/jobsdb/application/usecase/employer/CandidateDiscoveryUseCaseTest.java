package com.darklordempeor.jobsdb.application.usecase.employer;

import com.darklordempeor.jobsdb.application.model.DiscoveredCandidate;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.port.CandidateDiscoveryPort;
import com.darklordempeor.jobsdb.domain.model.CandidateCriteria;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class CandidateDiscoveryUseCaseTest {
    final CandidateDiscoveryPort port = mock(CandidateDiscoveryPort.class);
    final CandidateDiscoveryUseCase useCase = new CandidateDiscoveryUseCase(port);
    @Test void normalizesLiteralFiltersAndClampsPagesWithoutInventingResults() {
        var criteria = new CandidateCriteria(" Java%_ ", " Bangkok ", " SQL ");
        var empty = new Page<DiscoveredCandidate>(List.of(),0,1,0);
        when(port.search(criteria,0,20)).thenReturn(empty);
        assertThat(useCase.search(" Java%_ "," Bangkok "," SQL ",-2,100)).isSameAs(empty);
        useCase.search(null,null,null,0,0);verify(port).search(new CandidateCriteria("","",""),0,1);
        var id=UUID.randomUUID();var candidate=new DiscoveredCandidate(id,"Name","Bangkok","Summary",List.of("Java"));
        when(port.find(id)).thenReturn(candidate);assertThat(useCase.find(id)).isSameAs(candidate);
        when(port.find(id)).thenThrow(new ResourceNotFoundException("Unavailable"));assertThatThrownBy(()->useCase.find(id)).isInstanceOf(ResourceNotFoundException.class);
    }
    @Test void validatesEveryFilterBeforeQueryingPersistence() {
        assertThatThrownBy(()->useCase.search("x".repeat(151),"","",0,12)).isInstanceOf(DomainException.class);
        assertThatThrownBy(()->useCase.search("","x".repeat(181),"",0,12)).isInstanceOf(DomainException.class);
        assertThatThrownBy(()->useCase.search("","","x".repeat(121),0,12)).isInstanceOf(DomainException.class);
        verifyNoInteractions(port);
    }
}
