package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.MessagingModels.*;
import com.darklordempeor.jobsdb.application.usecase.messaging.MessagingUseCase;
import com.darklordempeor.jobsdb.domain.model.ApplicationMessage;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@SecurityRequirement(name="bearer-jwt")
public class MessagingController {
    private final MessagingUseCase messages;
    public MessagingController(MessagingUseCase messages) {this.messages=messages;}
    public record SendRequest(@NotNull UUID clientMessageId,@NotBlank @Size(max=2000) String body) {}
    public record ReadRequest(@NotNull @Min(0) Long throughSequence) {}
    @GetMapping("/api/job-seeker/messages")
    @Operation(summary="Candidate conversation inbox",description="Only the candidate's applications with messages; page zero-based, size1..20 default8. Stable latest-message/application order. Includes total unread incoming-message count across all own threads. No message bodies, contact info, actor IDs or retry keys.")
    public ResponseEntity<ApiResponse<Inbox>> candidateInbox(Principal p,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="8") int size) {return response(messages.inbox(user(p),false,page,size));}
    @GetMapping("/api/employer/messages")
    @Operation(summary="Employer conversation inbox",description="Only applications to this employer's jobs, with existing messages. Same bounded inbox and unread shape as candidate inbox; candidate name uses submitted snapshot, without private notes/feedback/contact details.")
    public ResponseEntity<ApiResponse<Inbox>> employerInbox(Principal p,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="8") int size) {return response(messages.inbox(user(p),true,page,size));}
    @GetMapping("/api/job-seeker/applications/{id}/messages")
    @Operation(summary="Candidate application conversation",description="Participant only; missing/nonmember returns404. Empty conversation is allowed for an owned application. Messages newest sequence first, page0 latest, size1..50 default20. Public fields id/sequence/sender(CANDIDATE|EMPLOYER)/body/createdAt only. Read-only after terminal application status or participant ban/role change. Opening does not mark read.")
    public ResponseEntity<ApiResponse<Conversation>> candidateConversation(Principal p,@PathVariable UUID id,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size) {return response(messages.conversation(user(p),false,id,page,size));}
    @GetMapping("/api/employer/applications/{id}/messages")
    @Operation(summary="Employer application conversation",description="Job owner only; otherwise404. Same safe message pagination and explicit-read behavior as candidate conversation. No submitted private résumé, notes or scorecard data is enriched into messages.")
    public ResponseEntity<ApiResponse<Conversation>> employerConversation(Principal p,@PathVariable UUID id,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size) {return response(messages.conversation(user(p),true,id,page,size));}
    @PostMapping("/api/job-seeker/applications/{id}/messages")
    @Operation(summary="Candidate sends application message",description="Participant only. Explicit clientMessageId UUID and plain body1..2000 characters. SUBMITTED/REVIEWING and both accounts active only; existing closed job can continue its application conversation. Same key/body retries return the original message, including after terminal status; same key/different body returns409. Message/sequence/generic recipient notification commit together. No attachments, email or automatic application changes.")
    public ResponseEntity<ApiResponse<ApplicationMessage>> candidateSend(Principal p,@PathVariable UUID id,@Valid @RequestBody SendRequest request) {return response(messages.send(user(p),false,id,new Send(request.clientMessageId(),request.body())));}
    @PostMapping("/api/employer/applications/{id}/messages")
    @Operation(summary="Employer sends application message",description="Job owner only; same explicit duplicate-safe key/body, status/participant rules and transactional generic notification as candidate send. Nonmembers404, read-only409.")
    public ResponseEntity<ApiResponse<ApplicationMessage>> employerSend(Principal p,@PathVariable UUID id,@Valid @RequestBody SendRequest request) {return response(messages.send(user(p),true,id,new Send(request.clientMessageId(),request.body())));}
    @PutMapping("/api/job-seeker/applications/{id}/messages/read")
    @Operation(summary="Candidate marks displayed messages read",description="Own monotonic watermark throughSequence0..latest existing sequence. Never marks future messages read or moves backward. Only incoming messages contribute unread counts. Returns latest20-message page and updated own thread; does not mark notification inbox items read.")
    public ResponseEntity<ApiResponse<Conversation>> candidateRead(Principal p,@PathVariable UUID id,@Valid @RequestBody ReadRequest request) {return response(messages.markRead(user(p),false,id,request.throughSequence()));}
    @PutMapping("/api/employer/applications/{id}/messages/read")
    @Operation(summary="Employer marks displayed messages read",description="Job owner only; same monotonic own watermark and future-message protection. Read-only conversations may still be marked read.")
    public ResponseEntity<ApiResponse<Conversation>> employerRead(Principal p,@PathVariable UUID id,@Valid @RequestBody ReadRequest request) {return response(messages.markRead(user(p),true,id,request.throughSequence()));}
    private UUID user(Principal p) {return UUID.fromString(p.getName());}
    private <T> ResponseEntity<ApiResponse<T>> response(T value) {return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ApiResponse.success(value,"Conversation updated"));}
}
