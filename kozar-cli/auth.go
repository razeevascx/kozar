package main

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/url"
	"os"

	"time"

	"github.com/zalando/go-keyring"
)

const credentialService = "kozar-cli"

var errSignedOut = errors.New("not signed in. Run kozar auth login or set KOZAR_TOKEN")

func gatewayToken(endpoint string) (string, error) {
	if token := os.Getenv("KOZAR_TOKEN"); token != "" {
		return token, nil
	}
	token, err := keyring.Get(credentialService, endpoint)
	if errors.Is(err, keyring.ErrNotFound) {
		return "", errSignedOut
	}
	if err != nil {
		return "", errors.New("cannot read the OS keyring. Unlock it or set KOZAR_TOKEN")
	}
	if token == "" {
		return "", errSignedOut
	}
	return token, nil
}

func authenticate(ctx context.Context, args []string, out io.Writer, timeout time.Duration, login func(context.Context, *url.URL) (string, error)) error {
	if len(args) != 1 {
		return errors.New("usage: kozar auth login|status|logout. Never pass tokens as command arguments")
	}
	endpoint := gatewayURL()
	if err := validateTarget(target{URL: endpoint}); err != nil {
		return err
	}
	u, _ := url.Parse(endpoint)
	if u.RawQuery != "" {
		return errors.New("use a KOZAR_URL without query parameters for login")
	}
	env := os.Getenv("KOZAR_TOKEN") != ""
	message := func(text string, active bool) error {
		if _, human := out.(humanWriter); human {
			_, err := fmt.Fprintln(out, text)
			return err
		}
		return output(out, object{"message": text, "gateway": endpoint, "authenticated": active})
	}
	var token string
	var err error
	switch args[0] {
	case "logout":
		err = keyring.Delete(credentialService, endpoint)
		if err != nil && !errors.Is(err, keyring.ErrNotFound) {
			return errors.New("cannot remove the saved login. Check the OS keyring")
		}
		if env {
			return message("No saved login remains. KOZAR_TOKEN is still set. Unset it to sign out.", true)
		}
		if err != nil {
			return message("Already signed out.", false)
		}
		return message("Signed out on this device. Revoke the token in Agents to disable it everywhere.", false)
	case "login":
		if env {
			return errors.New("KOZAR_TOKEN is already set. Unset it before saving a login or run kozar auth status")
		}
		token, err = login(ctx, u)
	case "status":
		token, err = gatewayToken(endpoint)
		if errors.Is(err, errSignedOut) {
			return message("Not signed in. Run kozar auth login to connect to Kozar.", false)
		}
	default:
		return errors.New("unknown auth command. See kozar auth --help")
	}
	if err != nil {
		return err
	}
	session, err := openSession(ctx, httpTransport(endpoint, token), false, timeout)
	if err != nil {
		return errors.New("could not verify your session. Check KOZAR_URL, your connection and your sign-in credentials")
	}
	session.Close()
	if args[0] == "login" {
		if err = keyring.Set(credentialService, endpoint, token); err != nil {
			return errors.New("could not save your login. Unlock the OS keyring and try again")
		}
		return message("Signed in to "+u.Host+". Run kozar mcp servers to see your servers.", true)
	}
	source := "OS keyring"
	if env {
		source = "KOZAR_TOKEN"
	}
	return message(fmt.Sprintf("Signed in to %s via %s.", u.Host, source), true)
}
