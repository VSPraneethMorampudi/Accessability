<?php
/**
 * Settings → Accessibility Widget. Uses the Settings API (nonces, capability checks and
 * options.php handling come from core). Every field has a strict sanitizer.
 */

defined( 'ABSPATH' ) || exit;

final class A11yW_Settings {
	const OPTION = 'a11yw_settings';

	const FEATURES = array(
		'textSize', 'lineHeight', 'textSpacing', 'font', 'boldText', 'shortLines', 'contrast', 'saturation', 'colourFilter',
		'highlightLinks', 'highlightHeadings', 'bigCursor', 'pauseAnimation', 'hideImages', 'readingGuide',
		'focusMode', 'textMagnifier', 'bigTargets', 'focusOutline', 'readAloud', 'pageStructure', 'captions',
		'captionsBelow', 'muteSound', 'soundAlerts', 'readerView', 'skipLink',
	);

	public static function defaults() {
		return array(
			'preset'        => 'commercial',
			'languages'     => array( 'en', 'hi' ),
			'side'          => 'right',
			'bottom'        => 24,
			'side_offset'   => 24,
			'statement_url' => '',
			'report_url'    => '',
			'shortcut'      => true,
			'accent'        => '',
			'tts_endpoint'  => '',
			'exclude'       => '',
			'disabled'      => array(),
		);
	}

	public static function get() {
		$saved = get_option( self::OPTION, array() );
		return wp_parse_args( is_array( $saved ) ? $saved : array(), self::defaults() );
	}

	public static function init() {
		add_action( 'admin_menu', array( __CLASS__, 'menu' ) );
		add_action( 'admin_init', array( __CLASS__, 'register' ) );
	}

	public static function menu() {
		add_options_page(
			__( 'Accessibility Widget', 'a11y-widget' ),
			__( 'Accessibility Widget', 'a11y-widget' ),
			'manage_options',
			'a11y-widget',
			array( __CLASS__, 'render' )
		);
	}

	public static function register() {
		register_setting(
			'a11yw',
			self::OPTION,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( __CLASS__, 'sanitize' ),
				'default'           => self::defaults(),
			)
		);
	}

	public static function sanitize( $in ) {
		$in  = is_array( $in ) ? $in : array();
		$out = self::defaults();

		$out['preset'] = ( isset( $in['preset'] ) && 'gov' === $in['preset'] ) ? 'gov' : 'commercial';
		$langs         = isset( $in['languages'] ) ? (array) $in['languages'] : array();
		$out['languages'] = array_values( array_intersect( array( 'en', 'hi' ), array_map( 'sanitize_key', $langs ) ) );
		if ( ! $out['languages'] ) {
			$out['languages'] = array( 'en' );
		}
		$out['side']        = ( isset( $in['side'] ) && 'left' === $in['side'] ) ? 'left' : 'right';
		$out['bottom']      = min( 400, absint( $in['bottom'] ?? 24 ) );
		$out['side_offset'] = min( 400, absint( $in['side_offset'] ?? 24 ) );
		$out['statement_url'] = esc_url_raw( $in['statement_url'] ?? '', array( 'http', 'https' ) );
		$out['report_url']    = esc_url_raw( $in['report_url'] ?? '', array( 'http', 'https', 'mailto' ) );
		$out['shortcut']      = ! empty( $in['shortcut'] );
		$out['accent']        = sanitize_hex_color( $in['accent'] ?? '' ) ?: '';
		$out['tts_endpoint']  = esc_url_raw( $in['tts_endpoint'] ?? '', array( 'http', 'https' ) );

		$exclude = sanitize_text_field( $in['exclude'] ?? '' );
		// It ends up inside a CSS rule: refuse anything that could close or open a block.
		$out['exclude'] = preg_match( '/[{}<>;@\\\\]/', $exclude ) ? '' : $exclude;

		$enabled         = isset( $in['enabled'] ) ? array_map( 'sanitize_text_field', (array) $in['enabled'] ) : array();
		$out['disabled'] = array_values( array_diff( self::FEATURES, $enabled ) );

		// Gov deployments: no cross-origin TTS endpoint (the widget enforces this too).
		if ( 'gov' === $out['preset'] && $out['tts_endpoint'] && wp_parse_url( $out['tts_endpoint'], PHP_URL_HOST ) && wp_parse_url( $out['tts_endpoint'], PHP_URL_HOST ) !== wp_parse_url( home_url(), PHP_URL_HOST ) ) {
			add_settings_error( self::OPTION, 'tts', __( 'Government preset: the TTS endpoint must be on this site\'s own domain.', 'a11y-widget' ) );
			$out['tts_endpoint'] = '';
		}
		return $out;
	}

	public static function render() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$o    = self::get();
		$name = self::OPTION;
		?>
		<div class="wrap">
			<h1><?php esc_html_e( 'Accessibility Widget', 'a11y-widget' ); ?></h1>
			<div class="notice notice-info inline"><p>
				<?php esc_html_e( 'This widget lets visitors adjust how pages look and sound. It does not make a site WCAG or GIGW compliant: fix issues in the site itself and describe the widget as an optional aid in your accessibility statement.', 'a11y-widget' ); ?>
			</p></div>
			<form method="post" action="options.php">
				<?php settings_fields( 'a11yw' ); ?>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><label for="a11yw-preset"><?php esc_html_e( 'Preset', 'a11y-widget' ); ?></label></th>
						<td>
							<select id="a11yw-preset" name="<?php echo esc_attr( $name ); ?>[preset]">
								<option value="commercial" <?php selected( $o['preset'], 'commercial' ); ?>><?php esc_html_e( 'Commercial', 'a11y-widget' ); ?></option>
								<option value="gov" <?php selected( $o['preset'], 'gov' ); ?>><?php esc_html_e( 'Government (Hindi first, no analytics, self-hosted only)', 'a11y-widget' ); ?></option>
							</select>
						</td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Languages', 'a11y-widget' ); ?></th>
						<td><fieldset><legend class="screen-reader-text"><?php esc_html_e( 'Languages', 'a11y-widget' ); ?></legend>
							<?php foreach ( array( 'hi' => 'हिन्दी', 'en' => 'English' ) as $code => $label ) : ?>
								<label><input type="checkbox" name="<?php echo esc_attr( $name ); ?>[languages][]" value="<?php echo esc_attr( $code ); ?>" <?php checked( in_array( $code, $o['languages'], true ) ); ?>> <span lang="<?php echo esc_attr( $code ); ?>"><?php echo esc_html( $label ); ?></span></label><br>
							<?php endforeach; ?>
						</fieldset></td>
					</tr>
					<tr>
						<th scope="row"><label for="a11yw-side"><?php esc_html_e( 'Button position', 'a11y-widget' ); ?></label></th>
						<td>
							<select id="a11yw-side" name="<?php echo esc_attr( $name ); ?>[side]">
								<option value="right" <?php selected( $o['side'], 'right' ); ?>><?php esc_html_e( 'Bottom right', 'a11y-widget' ); ?></option>
								<option value="left" <?php selected( $o['side'], 'left' ); ?>><?php esc_html_e( 'Bottom left', 'a11y-widget' ); ?></option>
							</select>
							<label for="a11yw-bottom"><?php esc_html_e( 'Distance from bottom (px)', 'a11y-widget' ); ?></label>
							<input id="a11yw-bottom" type="number" min="0" max="400" name="<?php echo esc_attr( $name ); ?>[bottom]" value="<?php echo esc_attr( (string) $o['bottom'] ); ?>" class="small-text">
							<label for="a11yw-side-offset"><?php esc_html_e( 'Distance from side (px)', 'a11y-widget' ); ?></label>
							<input id="a11yw-side-offset" type="number" min="0" max="400" name="<?php echo esc_attr( $name ); ?>[side_offset]" value="<?php echo esc_attr( (string) $o['side_offset'] ); ?>" class="small-text">
							<p class="description"><?php esc_html_e( 'Move it clear of cookie banners and chat buttons.', 'a11y-widget' ); ?></p>
						</td>
					</tr>
					<tr>
						<th scope="row"><label for="a11yw-statement"><?php esc_html_e( 'Accessibility statement URL', 'a11y-widget' ); ?></label></th>
						<td><input id="a11yw-statement" type="url" class="regular-text" name="<?php echo esc_attr( $name ); ?>[statement_url]" value="<?php echo esc_attr( $o['statement_url'] ); ?>"></td>
					</tr>
					<tr>
						<th scope="row"><label for="a11yw-report"><?php esc_html_e( '"Report a problem" URL or mailto:', 'a11y-widget' ); ?></label></th>
						<td><input id="a11yw-report" type="text" class="regular-text" name="<?php echo esc_attr( $name ); ?>[report_url]" value="<?php echo esc_attr( $o['report_url'] ); ?>"></td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Keyboard shortcut', 'a11y-widget' ); ?></th>
						<td><label><input type="checkbox" name="<?php echo esc_attr( $name ); ?>[shortcut]" value="1" <?php checked( $o['shortcut'] ); ?>> <?php esc_html_e( 'Alt+Shift+A opens the panel', 'a11y-widget' ); ?></label></td>
					</tr>
					<tr>
						<th scope="row"><label for="a11yw-accent"><?php esc_html_e( 'Accent colour', 'a11y-widget' ); ?></label></th>
						<td><input id="a11yw-accent" type="text" placeholder="#0b5fff" class="small-text" name="<?php echo esc_attr( $name ); ?>[accent]" value="<?php echo esc_attr( $o['accent'] ); ?>">
						<p class="description"><?php esc_html_e( 'Hex colour. Colours with less than 4.5:1 contrast against white are ignored.', 'a11y-widget' ); ?></p></td>
					</tr>
					<tr>
						<th scope="row"><label for="a11yw-tts"><?php esc_html_e( 'Cloud voice endpoint (optional)', 'a11y-widget' ); ?></label></th>
						<td><input id="a11yw-tts" type="url" class="regular-text" name="<?php echo esc_attr( $name ); ?>[tts_endpoint]" value="<?php echo esc_attr( $o['tts_endpoint'] ); ?>">
						<p class="description"><?php esc_html_e( 'Your own TTS proxy. Leave empty to use the browser\'s built-in voices.', 'a11y-widget' ); ?></p></td>
					</tr>
					<tr>
						<th scope="row"><label for="a11yw-exclude"><?php esc_html_e( 'Leave these regions alone', 'a11y-widget' ); ?></label></th>
						<td><input id="a11yw-exclude" type="text" class="regular-text" placeholder=".map, #chart" name="<?php echo esc_attr( $name ); ?>[exclude]" value="<?php echo esc_attr( $o['exclude'] ); ?>">
						<p class="description"><?php esc_html_e( 'CSS selectors for maps or charts that colour changes would break.', 'a11y-widget' ); ?></p></td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Controls offered', 'a11y-widget' ); ?></th>
						<td><fieldset><legend class="screen-reader-text"><?php esc_html_e( 'Controls offered', 'a11y-widget' ); ?></legend>
							<?php foreach ( self::FEATURES as $f ) : ?>
								<label><input type="checkbox" name="<?php echo esc_attr( $name ); ?>[enabled][]" value="<?php echo esc_attr( $f ); ?>" <?php checked( ! in_array( $f, $o['disabled'], true ) ); ?>> <?php echo esc_html( $f ); ?></label><br>
							<?php endforeach; ?>
						</fieldset></td>
					</tr>
				</table>
				<?php submit_button(); ?>
			</form>
		</div>
		<?php
	}
}
