package com.hired.model;

import jakarta.json.bind.annotation.JsonbTransient;
import java.time.LocalDateTime;

/** A mailbox a user connected for email sync. The encrypted password and the IMAP bookkeeping never leave the server. */
public class MailAccount {

    private long userId;
    private String imapHost;
    private int imapPort;
    private boolean useSsl;
    private String username;
    private String passwordEncrypted;
    private long uidValidity;
    private long lastUid;
    private LocalDateTime connectedAt;
    private LocalDateTime lastCheckedAt;
    private String lastError;

    public MailAccount() {
    }

    @JsonbTransient
    public long getUserId() {
        return userId;
    }

    @JsonbTransient
    public void setUserId(long userId) {
        this.userId = userId;
    }

    public String getImapHost() {
        return imapHost;
    }

    public void setImapHost(String imapHost) {
        this.imapHost = imapHost;
    }

    public int getImapPort() {
        return imapPort;
    }

    public void setImapPort(int imapPort) {
        this.imapPort = imapPort;
    }

    public boolean isUseSsl() {
        return useSsl;
    }

    public void setUseSsl(boolean useSsl) {
        this.useSsl = useSsl;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    @JsonbTransient
    public String getPasswordEncrypted() {
        return passwordEncrypted;
    }

    @JsonbTransient
    public void setPasswordEncrypted(String passwordEncrypted) {
        this.passwordEncrypted = passwordEncrypted;
    }

    @JsonbTransient
    public long getUidValidity() {
        return uidValidity;
    }

    @JsonbTransient
    public void setUidValidity(long uidValidity) {
        this.uidValidity = uidValidity;
    }

    @JsonbTransient
    public long getLastUid() {
        return lastUid;
    }

    @JsonbTransient
    public void setLastUid(long lastUid) {
        this.lastUid = lastUid;
    }

    public LocalDateTime getConnectedAt() {
        return connectedAt;
    }

    public void setConnectedAt(LocalDateTime connectedAt) {
        this.connectedAt = connectedAt;
    }

    public LocalDateTime getLastCheckedAt() {
        return lastCheckedAt;
    }

    public void setLastCheckedAt(LocalDateTime lastCheckedAt) {
        this.lastCheckedAt = lastCheckedAt;
    }

    public String getLastError() {
        return lastError;
    }

    public void setLastError(String lastError) {
        this.lastError = lastError;
    }
}
