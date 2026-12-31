<?php
// Removes the plugin's single option. Visitors' settings live in their own browsers, not here.
defined( 'WP_UNINSTALL_PLUGIN' ) || exit;
delete_option( 'a11yw_settings' );
