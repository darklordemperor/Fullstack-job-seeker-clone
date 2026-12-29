package com.darklordempeor.jobsdb.application.usecase.employer;
import com.darklordempeor.jobsdb.application.model.CompanyModels.*;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.port.CompanyPort;
import com.darklordempeor.jobsdb.domain.exception.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.mockito.Mockito.*;
import static org.assertj.core.api.Assertions.*;
class CompanyUseCaseTest {
    final CompanyPort port=mock(CompanyPort.class);
    final CompanyUseCase useCase=new CompanyUseCase(port,new JobEnrichment(ids->Map.of()));
    final UUID company=UUID.randomUUID(),user=UUID.randomUUID();
    @Test void clampsPublicAndPrivatePagesAndRejectsOversizedSearch(){
        useCase.directory(" Company ",-1,100);verify(port).directory("Company",0,20);
        useCase.directory(null,0,0);verify(port).directory("",0,1);
        assertThatThrownBy(()->useCase.directory("x".repeat(151),0,12)).isInstanceOf(DomainException.class);
        useCase.following(user,-1,100);verify(port).following(user,0,20);useCase.following(user,0,0);verify(port).following(user,0,1);
    }
    @Test void sanitizesPublicWebsiteAndEnrichesOnlyVisibleCompanyJobs(){
        when(port.publicProfile(company)).thenReturn(new PublicProfile(company,"Name","javascript:alert(1)","Description","Bangkok",0));
        assertThat(useCase.profile(company).website()).isEmpty();
        when(port.publicJobs(company,0,8)).thenReturn(new Page<>(List.of(),0,1,0));assertThat(useCase.jobs(company,-1,100).content()).isEmpty();
        when(port.publicJobs(company,0,1)).thenReturn(new Page<>(List.of(),0,1,0));useCase.jobs(company,0,0);verify(port).publicJobs(company,0,1);
    }
    @Test void followingChecksVisibilityButUnfollowCanRemoveUnavailableTargets(){
        when(port.publicProfile(company)).thenReturn(new PublicProfile(company,"Name","","","",0));
        useCase.state(user,company);verify(port).followState(user,company);useCase.follow(user,company,false);verify(port).follow(user,company,false);
        when(port.publicProfile(company)).thenThrow(new ResourceNotFoundException("Unavailable"));
        assertThatThrownBy(()->useCase.follow(user,company,true)).isInstanceOf(ResourceNotFoundException.class);verify(port,never()).follow(user,company,true);
        useCase.unfollow(user,company);verify(port).unfollow(user,company);
    }
}
