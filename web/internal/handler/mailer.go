package handler

import (
	"errors"
	"fmt"
	"mime"
	"net"
	"net/mail"
	"net/smtp"
	"strings"
	"time"
)

// MailerConfig holds SMTP settings for outgoing email (invitations and magic
// links). Works with Mailtrap: host bulk.smtp.mailtrap.io, port 587.
type MailerConfig struct {
	Host string
	Port string
	User string
	Pass string
	From string
}

type mailer struct {
	cfg MailerConfig
}

func newMailer(cfg MailerConfig) mailer {
	cfg.Host = strings.TrimSpace(cfg.Host)
	cfg.Port = strings.TrimSpace(cfg.Port)
	cfg.User = strings.TrimSpace(cfg.User)
	cfg.From = strings.TrimSpace(cfg.From)
	if cfg.Port == "" {
		cfg.Port = "587"
	}
	if cfg.From == "" {
		cfg.From = "BISA <hello@noreply.1only.my.id>"
	}
	return mailer{cfg: cfg}
}

// send delivers one HTML email through the configured SMTP server.
func (m mailer) send(to, subject, htmlBody string) error {
	if m.cfg.Host == "" {
		return errors.New("SMTP_HOST belum diatur di server")
	}
	if strings.ContainsAny(to, "\r\n") || strings.ContainsAny(subject, "\r\n") {
		return errors.New("alamat atau subjek email tidak valid")
	}
	fromAddress := m.cfg.From
	if parsed, err := mail.ParseAddress(m.cfg.From); err == nil {
		fromAddress = parsed.Address
	}
	addr := net.JoinHostPort(m.cfg.Host, m.cfg.Port)
	auth := smtp.PlainAuth("", m.cfg.User, m.cfg.Pass, m.cfg.Host)

	headers := []string{
		"From: " + m.cfg.From,
		"To: " + to,
		"Subject: " + mime.QEncoding.Encode("utf-8", subject),
		"Date: " + time.Now().Format(time.RFC1123Z),
		"MIME-Version: 1.0",
		"Content-Type: text/html; charset=\"UTF-8\"",
		"Content-Transfer-Encoding: 8bit",
	}
	message := []byte(strings.Join(headers, "\r\n") + "\r\n\r\n" + htmlBody)
	if err := smtp.SendMail(addr, auth, fromAddress, []string{to}, message); err != nil {
		return fmt.Errorf("gagal mengirim email via SMTP: %w", err)
	}
	return nil
}
