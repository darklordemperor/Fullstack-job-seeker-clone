package com.darklordempeor.jobsdb.application.usecase.notification;

import com.darklordempeor.jobsdb.application.port.NotificationPort;
import com.darklordempeor.jobsdb.application.port.RealtimeEventPort;
import com.darklordempeor.jobsdb.application.model.NotificationModels.Draft;
import com.darklordempeor.jobsdb.application.model.HiringModels.ApplicationView;
import com.darklordempeor.jobsdb.domain.model.*;
import com.darklordempeor.jobsdb.domain.model.Notification.Kind;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Propagation;

/** Joins the workflow transaction; a failed notification rolls back the business event too. */
@Service
@Transactional(propagation=Propagation.MANDATORY)
public class NotificationPublisher {
    private final NotificationPort port;
    private final RealtimeEventPort realtime;

    public NotificationPublisher(NotificationPort port) {
        this(port, RealtimeEventPort.noop());
    }

    @Autowired
    public NotificationPublisher(NotificationPort port, RealtimeEventPort realtime) {
        this.port = port;
        this.realtime = realtime == null ? RealtimeEventPort.noop() : realtime;
    }

    public void message(com.darklordempeor.jobsdb.application.model.MessagingModels.Context context,ApplicationMessage message,UUID recipient) {
        String viewer=recipient.equals(context.employerId())?"employer":"job-seeker";
        String href = "/"+viewer+"/messages?applicationId="+context.applicationId();
        port.publish(new Draft(recipient,"message:"+message.id(),Kind.APPLICATION_MESSAGE,"New application message",
            "Open your application conversation to read the new message.",href));
        realtime.publishMessage(recipient, context.applicationId(), message.sequence());
        realtime.publishNotification(recipient, Kind.APPLICATION_MESSAGE.name(), href);
    }
    public void submitted(JobApplication application, Job job) {
        String href = "/employer/applicants/"+job.id()+"?applicationId="+application.id();
        port.publish(new Draft(job.employerId(), "application:"+application.id()+":submitted", Kind.NEW_APPLICATION,
            "New application", "A candidate applied for " + job.title() + ".", href));
        realtime.publishNotification(job.employerId(), Kind.NEW_APPLICATION.name(), href);
    }
    public void statusChanged(ApplicationView application) {
        String href = "/job-seeker/my-applications?applicationId="+application.id();
        port.publish(new Draft(application.jobSeekerId(), "application:"+application.id()+":"+application.status(), Kind.APPLICATION_STATUS,
            "Application update", "Your application for "+application.jobTitle()+" is now "+application.status()+".", href));
        realtime.publishNotification(application.jobSeekerId(), Kind.APPLICATION_STATUS.name(), href);
    }
    public void withdrawn(ApplicationView application, UUID employer) {
        String href = "/employer/applicants/"+application.jobId()+"?applicationId="+application.id();
        port.publish(new Draft(employer, "application:"+application.id()+":withdrawn", Kind.APPLICATION_STATUS,
            "Application withdrawn", "A candidate withdrew their application for "+application.jobTitle()+".", href));
        realtime.publishNotification(employer, Kind.APPLICATION_STATUS.name(), href);
    }
    public void interview(Interview interview, Kind kind, UUID recipient) {
        String title = switch (kind) {
            case INTERVIEW_PROPOSED -> "Interview invitation";
            case INTERVIEW_RESCHEDULED -> "New interview times";
            case INTERVIEW_CONFIRMED -> "Interview confirmed";
            case INTERVIEW_DECLINED -> "Interview declined";
            case INTERVIEW_CANCELLED -> "Interview cancelled";
            case INTERVIEW_COMPLETED -> "Interview completed";
            case INTERVIEW_NO_SHOW -> "Interview marked as no-show";
            default -> throw new IllegalArgumentException("Expected an interview event");
        };
        String viewer = recipient.equals(interview.employerId()) ? "employer" : "job-seeker";
        String href = "/"+viewer+"/interviews?interviewId="+interview.id();
        port.publish(new Draft(recipient,"interview:"+interview.id()+":"+interview.version(),kind,title,
            "Open the interview to review its latest details.",href));
        realtime.publishNotification(recipient, kind.name(), href);
    }
    public void offerSent(UUID candidateId, UUID applicationId, UUID offerId, String jobTitle) {
        String href = "/job-seeker/my-applications?applicationId=" + applicationId;
        port.publish(new Draft(candidateId, "offer:" + offerId + ":sent", Kind.APPLICATION_STATUS,
                "Job offer received", "You received a job offer for " + jobTitle + ".", href));
        realtime.publishNotification(candidateId, Kind.APPLICATION_STATUS.name(), href);
    }
    public void offerWithdrawn(UUID candidateId, UUID applicationId, UUID offerId, String jobTitle) {
        String href = "/job-seeker/my-applications?applicationId=" + applicationId;
        port.publish(new Draft(candidateId, "offer:" + offerId + ":withdrawn", Kind.APPLICATION_STATUS,
                "Job offer withdrawn", "The job offer for " + jobTitle + " was withdrawn.", href));
        realtime.publishNotification(candidateId, Kind.APPLICATION_STATUS.name(), href);
    }
    public void offerResponded(UUID employerId, UUID jobId, UUID applicationId, UUID offerId, String jobTitle, boolean accepted) {
        String href = "/employer/applicants/" + jobId + "?applicationId=" + applicationId;
        String title = accepted ? "Job offer accepted" : "Job offer declined";
        String body = accepted
                ? "A candidate accepted your job offer for " + jobTitle + "."
                : "A candidate declined your job offer for " + jobTitle + ".";
        port.publish(new Draft(employerId, "offer:" + offerId + ":" + (accepted ? "accepted" : "declined"),
                Kind.APPLICATION_STATUS, title, body, href));
        realtime.publishNotification(employerId, Kind.APPLICATION_STATUS.name(), href);
    }
}
