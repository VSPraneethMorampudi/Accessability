<?php

namespace Drupal\a11yw\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;

/**
 * Configuration form at /admin/config/user-interface/a11yw.
 */
class SettingsForm extends ConfigFormBase {

  const FEATURES = [
    'textSize', 'lineHeight', 'textSpacing', 'font', 'boldText', 'shortLines', 'contrast', 'saturation', 'colourFilter',
    'highlightLinks', 'highlightHeadings', 'bigCursor', 'pauseAnimation', 'hideImages', 'readingGuide',
    'focusMode', 'textMagnifier', 'bigTargets', 'focusOutline', 'readAloud', 'pageStructure', 'captions',
    'captionsBelow', 'muteSound', 'soundAlerts', 'readerView', 'skipLink',
  ];

  public function getFormId() {
    return 'a11yw_settings';
  }

  protected function getEditableConfigNames() {
    return ['a11yw.settings'];
  }

  public function buildForm(array $form, FormStateInterface $form_state) {
    $c = $this->config('a11yw.settings');
    $form['notice'] = [
      '#markup' => '<p>' . $this->t('This widget lets visitors adjust how pages look and sound. It does not make a site WCAG or GIGW compliant.') . '</p>',
    ];
    $form['preset'] = [
      '#type' => 'select',
      '#title' => $this->t('Preset'),
      '#options' => ['commercial' => $this->t('Commercial'), 'gov' => $this->t('Government (Hindi first, no analytics, self-hosted only)')],
      '#default_value' => $c->get('preset'),
    ];
    $form['languages'] = [
      '#type' => 'checkboxes',
      '#title' => $this->t('Languages'),
      '#options' => ['hi' => 'हिन्दी', 'en' => 'English'],
      '#default_value' => (array) $c->get('languages'),
    ];
    $form['side'] = [
      '#type' => 'radios',
      '#title' => $this->t('Button position'),
      '#options' => ['right' => $this->t('Bottom right'), 'left' => $this->t('Bottom left')],
      '#default_value' => $c->get('side'),
    ];
    $form['bottom'] = ['#type' => 'number', '#title' => $this->t('Distance from bottom (px)'), '#min' => 0, '#max' => 400, '#default_value' => $c->get('bottom')];
    $form['side_offset'] = ['#type' => 'number', '#title' => $this->t('Distance from side (px)'), '#min' => 0, '#max' => 400, '#default_value' => $c->get('side_offset')];
    $form['statement_url'] = ['#type' => 'url', '#title' => $this->t('Accessibility statement URL'), '#default_value' => $c->get('statement_url')];
    $form['report_url'] = ['#type' => 'textfield', '#title' => $this->t('"Report a problem" URL or mailto:'), '#default_value' => $c->get('report_url')];
    $form['shortcut'] = ['#type' => 'checkbox', '#title' => $this->t('Alt+Shift+A opens the panel'), '#default_value' => $c->get('shortcut')];
    $form['accent'] = ['#type' => 'textfield', '#title' => $this->t('Accent colour (hex)'), '#size' => 8, '#default_value' => $c->get('accent')];
    $form['tts_endpoint'] = ['#type' => 'url', '#title' => $this->t('Cloud voice endpoint (optional, your own proxy)'), '#default_value' => $c->get('tts_endpoint')];
    $form['exclude'] = ['#type' => 'textfield', '#title' => $this->t('Leave these regions alone (CSS selectors)'), '#default_value' => $c->get('exclude')];
    $form['enabled'] = [
      '#type' => 'checkboxes',
      '#title' => $this->t('Controls offered'),
      '#options' => array_combine(self::FEATURES, self::FEATURES),
      '#default_value' => array_values(array_diff(self::FEATURES, (array) $c->get('disabled'))),
    ];
    return parent::buildForm($form, $form_state);
  }

  public function validateForm(array &$form, FormStateInterface $form_state) {
    $accent = trim((string) $form_state->getValue('accent'));
    if ($accent !== '' && !preg_match('/^#([0-9a-f]{3}|[0-9a-f]{6})$/i', $accent)) {
      $form_state->setErrorByName('accent', $this->t('Use a hex colour like #0b5fff.'));
    }
    if (preg_match('/[{}<>;@\\\\]/', (string) $form_state->getValue('exclude'))) {
      $form_state->setErrorByName('exclude', $this->t('Selectors may not contain { } < > ; @ or backslashes.'));
    }
    $report = trim((string) $form_state->getValue('report_url'));
    if ($report !== '' && !preg_match('#^(https?://|mailto:|/)#i', $report)) {
      $form_state->setErrorByName('report_url', $this->t('Use an http(s) URL, a site path or a mailto: address.'));
    }
    $tts = (string) $form_state->getValue('tts_endpoint');
    if ($form_state->getValue('preset') === 'gov' && $tts !== '') {
      $host = parse_url($tts, PHP_URL_HOST);
      if ($host && $host !== \Drupal::request()->getHost()) {
        $form_state->setErrorByName('tts_endpoint', $this->t('Government preset: the endpoint must be on this site\'s own domain.'));
      }
    }
    parent::validateForm($form, $form_state);
  }

  public function submitForm(array &$form, FormStateInterface $form_state) {
    $enabled = array_values(array_filter((array) $form_state->getValue('enabled')));
    $this->config('a11yw.settings')
      ->set('preset', $form_state->getValue('preset') === 'gov' ? 'gov' : 'commercial')
      ->set('languages', array_values(array_filter((array) $form_state->getValue('languages'))))
      ->set('side', $form_state->getValue('side') === 'left' ? 'left' : 'right')
      ->set('bottom', min(400, max(0, (int) $form_state->getValue('bottom'))))
      ->set('side_offset', min(400, max(0, (int) $form_state->getValue('side_offset'))))
      ->set('statement_url', trim((string) $form_state->getValue('statement_url')))
      ->set('report_url', trim((string) $form_state->getValue('report_url')))
      ->set('shortcut', (bool) $form_state->getValue('shortcut'))
      ->set('accent', trim((string) $form_state->getValue('accent')))
      ->set('tts_endpoint', trim((string) $form_state->getValue('tts_endpoint')))
      ->set('exclude', trim((string) $form_state->getValue('exclude')))
      ->set('disabled', array_values(array_diff(self::FEATURES, $enabled)))
      ->save();
    parent::submitForm($form, $form_state);
  }

}
