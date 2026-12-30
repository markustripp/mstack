# Auth runtime checks

Keep the approved, deployed ARM64-compatible reference in [auth-image](auth-image). The Auth runtime workflow checks its Node 26 LTS version every six hours, including releases missing a security flag. Enable GitHub Actions failure notifications. The daily Security workflow scans this digest and the latest main build with Trivy.

On each single-replica Uncloud host, install the following from this directory as root. Set `service` to the Uncloud service name. Use the same digest here and in the deployment. For Commerce copy the value of `AUTH_IMAGE` from its release manifest into the host's `auth-image` file.

```sh
service=auth
install -d /opt/mstack/security
install -m 0644 check-auth.py auth-image /opt/mstack/security/
install -m 0644 mstack-auth-check@.* /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now "mstack-auth-check@$service.timer"
systemctl start "mstack-auth-check@$service.service"
journalctl -u "mstack-auth-check@$service.service" -n 10
```

The timer compares the running image ID with Docker's local copy of the approved digest and checks the Node executable of PID 1. It fails on drift, missing containers or an unavailable release index. Host failures appear in systemd and the journal. GitHub independently checks the committed digest and cannot see local drift. Update the pin after each rollout and rerun the service. Neither check installs updates.
