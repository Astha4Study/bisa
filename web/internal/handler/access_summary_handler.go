package handler

import (
	"github.com/gofiber/fiber/v2"

	"bisa/internal/middleware"
	"bisa/internal/repository"
	"bisa/internal/service"
	"bisa/pkg/response"
)

// AccessSummaryHandler serves the aggregated "Hak Akses & Peran" payload so the
// dashboard fetches anggota, undangan, dan permintaan bergabung sekaligus
// (satu request per penyegaran) alih-alih tiga request terpisah.
type AccessSummaryHandler struct {
	users   service.UserService
	invites repository.InviteRepository
	auth    service.AuthService
}

func NewAccessSummaryHandler(users service.UserService, invites repository.InviteRepository, auth service.AuthService) *AccessSummaryHandler {
	return &AccessSummaryHandler{users: users, invites: invites, auth: auth}
}

type accessSummaryResponse struct {
	Members      any  `json:"members"`
	Invitations  any  `json:"invitations"`
	JoinRequests any  `json:"join_requests"`
	CanManage    bool `json:"can_manage"`
}

func (h *AccessSummaryHandler) Summary(c *fiber.Ctx) error {
	principal, ok := middleware.Principal(c)
	if !ok {
		return response.Fail(c, fiber.StatusUnauthorized, "UNAUTHENTICATED", "authentication is required")
	}

	if !principal.HasPermission("user.manage") {
		// Staf: ringkasan nama & peran saja, tanpa email atau wewenang kelola.
		members, err := h.users.ListMembers(c.UserContext(), principal.Store.ID, principal.User.ID)
		if err != nil {
			return err
		}
		return response.OK(c, accessSummaryResponse{
			Members:      members,
			Invitations:  []invitationResponse{},
			JoinRequests: []struct{}{},
			CanManage:    false,
		})
	}

	users, err := h.users.List(c.UserContext(), principal.Store.ID)
	if err != nil {
		return err
	}

	invitationItems := make([]invitationResponse, 0)
	var joinRequests any = []struct{}{}
	if principal.HasPermission("invite.manage") {
		invites, err := h.invites.List(c.UserContext(), principal.Store.ID)
		if err != nil {
			return err
		}
		requests, err := h.auth.ListJoinRequests(c.UserContext(), principal.Store.ID)
		if err != nil {
			return err
		}

		for _, invite := range invites {
			invitationItems = append(invitationItems, invitationResponse{
				ID:          invite.ID,
				Email:       invite.Email,
				Permissions: invite.Permissions,
				ExpiresAt:   invite.ExpiresAt,
			})
		}
		joinRequests = requests
	}

	return response.OK(c, accessSummaryResponse{
		Members:      users,
		Invitations:  invitationItems,
		JoinRequests: joinRequests,
		CanManage:    true,
	})
}
