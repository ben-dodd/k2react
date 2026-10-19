import { withStyles } from '@material-ui/core/styles'
import { fetchCocs, fetchCocsByJobNumber, fetchCocsBySearch, setAnalyst } from 'actions/asbestosLab'
import { fetchWFMJobs } from 'actions/jobs'
import { fetchStaff } from 'actions/local'
import { styles } from 'config/styles'
import React from 'react'
import { connect } from 'react-redux'

//Modals
import { showModal } from 'actions/modal'
import {
  ASBESTOS_ACTION_DETAILS,
  ASBESTOS_ACTIONS,
  ASBESTOS_COC_EDIT,
  ASBESTOS_LOGGED_SAMPLES,
  ASBESTOS_SAMPLE_DETAILS,
  ASBESTOS_SAMPLE_EDIT,
  ASBESTOS_SAMPLE_EDIT_COC,
  ASBESTOS_SAMPLE_LOG,
  COC_LOG,
  CONFIRM_RESULT,
  DOWNLOAD_LAB_CERTIFICATE,
  SOIL_DETAILS
} from 'constants/modal-types'
import AsbestosActionDetailsModal from './modals/AsbestosActionDetailsModal'
import AsbestosActionsModal from './modals/AsbestosActionsModal'
import AsbestosSampleCocEditModal from './modals/AsbestosSampleCocEditModal'
import AsbestosSampleDetailsModal from './modals/AsbestosSampleDetailsModal'
import AsbestosSampleEditModal from './modals/AsbestosSampleEditModal'
import CocLogModal from './modals/CocLogModal'
import CocModal from './modals/CocModal'
import ConfirmResultModal from './modals/ConfirmResultModal'
import DownloadLabCertificateModal from './modals/DownloadLabCertificateModal'
import LoggedSamplesModal from './modals/LoggedSamplesModal'
import SampleLogModal from './modals/SampleLogModal'
import SoilDetailsModal from './modals/SoilDetailsModal'

import AsbestosAirCocCard from './components/AsbestosAirCocCard'
import AsbestosBulkCocCard from './components/AsbestosBulkCocCard'

import Button from '@material-ui/core/Button'
import FormControl from '@material-ui/core/FormControl'
import Input from '@material-ui/core/Input'
import InputAdornment from '@material-ui/core/InputAdornment'
import InputLabel from '@material-ui/core/InputLabel'
import LinearProgress from '@material-ui/core/LinearProgress'
import classNames from 'classnames'
import moment from 'moment'
import Select from 'react-select'

import { DatePicker } from '@material-ui/pickers'

const COC_STAGE_ORDER = {
  IN_TRANSIT: 0,
  RECEIVED: 1,
  ANALYSIS_STARTED: 2,
  ANALYSIS_COMPLETE: 3,
  ISSUED: 4
}

const getCocStageOrder = (coc) => {
  const status = (coc.status || '').toLowerCase()

  if (coc.versionUpToDate || status.startsWith('issued')) return COC_STAGE_ORDER.ISSUED
  if (status.startsWith('analysis complete') || status === 'ready for issue') return COC_STAGE_ORDER.ANALYSIS_COMPLETE
  if (
    status.startsWith('analysis started') ||
    status.startsWith('analysis partially') ||
    status.startsWith('all samples verified') ||
    status.startsWith('bulk id complete') ||
    status.startsWith('asbestos result complete')
  ) {
    return COC_STAGE_ORDER.ANALYSIS_STARTED
  }
  if (status.startsWith('received by lab') || status.startsWith('partially received by lab')) return COC_STAGE_ORDER.RECEIVED
  return COC_STAGE_ORDER.IN_TRANSIT
}

const mapStateToProps = (state) => {
  return {
    cocs: state.asbestosLab.cocs,
    search: state.local.search,
    me: state.local.me,
    staff: state.local.staff,
    clients: state.jobs.wfmClients,
    bulkAnalysts: state.asbestosLab.bulkAnalysts,
    analyst: state.asbestosLab.analyst,
    modalType: state.modal.modalType,
    modalTypeSecondary: state.modal.modalTypeSecondary,
    wfmJobs: state.jobs.wfmJobs,
    wfmAccessToken: state.local.wfmAccessToken
  }
}

const mapDispatchToProps = (dispatch) => {
  return {
    fetchCocs: () => dispatch(fetchCocs()),
    fetchCocsByJobNumber: (jobNumber) => dispatch(fetchCocsByJobNumber(jobNumber)),
    fetchCocsBySearch: (client, startDate, endDate) => dispatch(fetchCocsBySearch(client, startDate, endDate)),
    fetchStaff: () => dispatch(fetchStaff()),
    showModal: (modal) => dispatch(showModal(modal)),
    setAnalyst: (analyst) => dispatch(setAnalyst(analyst)),
    fetchWFMJobs: (accessToken, refreshToken) => dispatch(fetchWFMJobs(accessToken, refreshToken))
  }
}

class AsbestosLab extends React.PureComponent {
  state = {
    analyst: false,
    searchClient: '',
    searchJobNumber: '',
    searchStartDate: moment().subtract(1, 'months').format('YYYY-MM-DD'),
    searchEndDate: moment().format('YYYY-MM-DD')
  }

  componentDidMount() {
    this.props.fetchCocs()
    if (this.props.me && this.props.me.auth) {
      if (
        this.props.me.auth['Asbestos Air Analysis'] ||
        this.props.me.auth['Asbestos Admin'] ||
        this.props.me.auth['Asbestos Bulk Analysis']
      ) {
        this.setState({
          analyst: true
        })
        if (this.props.analyst !== this.props.me.name) this.props.setAnalyst(this.props.me.name)
      }
    }
    if (!this.props.staff || Object.keys(this.props.staff).length === 0) this.props.fetchStaff()
    this.getWFMData()
  }

  getWFMData = () => {
    if (this.props.wfmAccessToken && this.props.me) {
      if (!this.props.wfmJobs || this.props.wfmJobs.length === 0) {
        this.props.fetchWFMJobs(this.props.wfmAccessToken, this.props.me.wfmRefreshToken)
      }
    } else {
      console.log('token not here yet')
      setTimeout(this.getWFMData, 500)
    }
  }

  render() {
    const { cocs, classes, modalType, modalTypeSecondary } = this.props

    const filteredCocs = Object.keys(cocs)
      .filter((job) => {
        const coc = cocs[job]
        const matchesSearch =
          !this.props.search ||
          this.props.search
            .toLowerCase()
            .split(' ')
            .every((term) => `${job} ${coc.client} ${coc.address}`.toLowerCase().replace('ā', 'a').includes(term))
        const matchesClient = !this.state.searchClient || coc.client === this.state.searchClient
        const hasJobNumberSearch = this.state.searchJobNumber.trim() !== ''
        const matchesStartDate =
          hasJobNumberSearch ||
          !this.state.searchStartDate ||
          !moment(coc.lastModified.toDate()).isBefore(new Date(this.state.searchStartDate), 'day')
        const matchesEndDate =
          hasJobNumberSearch ||
          !this.state.searchEndDate ||
          !moment(coc.lastModified.toDate()).isAfter(new Date(this.state.searchEndDate), 'day')
        const matchesJobNumber = !hasJobNumberSearch || coc.jobNumber.includes(this.state.searchJobNumber.trim().toUpperCase())

        return matchesSearch && matchesClient && matchesStartDate && matchesEndDate && matchesJobNumber && coc.deleted !== true
      })
      .sort((aJob, bJob) => {
        const a = cocs[aJob]
        const b = cocs[bJob]
        const stageOrder = getCocStageOrder(a) - getCocStageOrder(b)
        if (stageOrder !== 0) return stageOrder

        const urgentA = a.priority > 0 || a.isClearance ? a.priority || 1 : 0
        const urgentB = b.priority > 0 || b.isClearance ? b.priority || 1 : 0

        if (a.versionUpToDate === b.versionUpToDate && urgentA === urgentB) {
          return a.versionUpToDate ? a.jobNumber.localeCompare(b.jobNumber) : 0
        }
        if (a.versionUpToDate && !b.versionUpToDate) return 1
        if (!a.versionUpToDate && b.versionUpToDate) return -1
        return urgentB - urgentA
      })

    return (
      <div className={classes.marginTopStandard}>
        {modalType === ASBESTOS_COC_EDIT && <CocModal />}
        {modalType === ASBESTOS_SAMPLE_LOG && <SampleLogModal />}
        {modalType === ASBESTOS_SAMPLE_EDIT && <AsbestosSampleEditModal />}
        {modalType === DOWNLOAD_LAB_CERTIFICATE && <DownloadLabCertificateModal />}
        {modalType === COC_LOG && <CocLogModal />}
        {modalType === CONFIRM_RESULT && <ConfirmResultModal />}
        {(modalType === ASBESTOS_SAMPLE_DETAILS || modalTypeSecondary === ASBESTOS_SAMPLE_DETAILS) && <AsbestosSampleDetailsModal />}
        {modalType === ASBESTOS_ACTIONS && <AsbestosActionsModal />}
        {modalTypeSecondary === SOIL_DETAILS && <SoilDetailsModal />}
        {modalTypeSecondary === ASBESTOS_SAMPLE_EDIT_COC && <AsbestosSampleCocEditModal />}
        {modalType === ASBESTOS_LOGGED_SAMPLES && <LoggedSamplesModal />}
        {modalTypeSecondary === ASBESTOS_ACTION_DETAILS && <AsbestosActionDetailsModal />}
        <span>
          <Button
            variant='outlined'
            className={classes.marginBottomSmall}
            onClick={() => {
              this.props.showModal({
                modalType: ASBESTOS_COC_EDIT,
                modalProps: {
                  title: 'Create New Chain of Custody',
                  doc: {
                    samples: {},
                    deleted: false,
                    versionUpToDate: false,
                    mostRecentIssueSent: false
                  },
                  isNew: true
                }
              })
            }}
          >
            New Chain of Custody
          </Button>
          <Button
            variant='outlined'
            className={classes.marginLeftBottomSmall}
            onClick={() => {
              this.props.showModal({
                modalType: ASBESTOS_LOGGED_SAMPLES,
                modalProps: {}
              })
            }}
          >
            Sample Log
          </Button>
        </span>
        <div className={classes.flexRow}>
          <div className={classes.searchBoxRoot}>
            <InputLabel className={classes.marginLeftBottomSmall}>Search by Job Number</InputLabel>
            <div>
              <FormControl>
                <InputLabel shrink>Job Number</InputLabel>
                <Input
                  id='searchJobNumber'
                  value={this.state.searchJobNumber}
                  onChange={(e) => this.setState({ searchJobNumber: e.target.value })}
                  startAdornment={<InputAdornment position='start'>AS</InputAdornment>}
                />
              </FormControl>
              <Button className={classes.buttonGo} onClick={() => this.props.fetchCocsByJobNumber(`AS${this.state.searchJobNumber}`)}>
                Go
              </Button>
            </div>
          </div>
          <div className={classes.spacerSmall} />
          <div className={classes.searchBoxRoot}>
            <InputLabel className={classes.marginLeftBottomSmall}>Search by Client and/or Date</InputLabel>
            <div className={classes.flexRow}>
              <FormControl className={classes.formSelectClient}>
                <InputLabel shrink>Client</InputLabel>
                <Select
                  className={classes.select}
                  defaultValue={{
                    label: this.state.searchClient,
                    id: this.state.searchClient
                  }}
                  options={this.props.clients.map((client) => ({
                    value: client.name,
                    label: client.name
                  }))}
                  onChange={(e) => this.setState({ searchClient: e ? e.value : '' })}
                  isClearable
                  isSearchable
                />
              </FormControl>
              <div className={classes.spacerSmall} />
              <DatePicker
                value={this.state.searchStartDate}
                autoOk
                label='From'
                openTo='year'
                format='D MMMM YYYY'
                views={['year', 'month', 'date']}
                clearable
                onChange={(date) => this.setState({ searchStartDate: date })}
              />
              <DatePicker
                value={this.state.searchEndDate}
                autoOk
                label='To'
                openTo='year'
                disableFuture
                format='D MMMM YYYY'
                clearable
                views={['year', 'month', 'date']}
                onChange={(date) => this.setState({ searchEndDate: date })}
              />
              <Button
                className={classes.buttonGo}
                onClick={() => this.props.fetchCocsBySearch(this.state.searchClient, this.state.searchStartDate, this.state.searchEndDate)}
              >
                Go
              </Button>
            </div>
          </div>
          <div className={classes.spacerSmall} />
          {this.state.analyst && (
            <div className={classes.searchBoxRoot}>
              <InputLabel className={classes.marginLeftBottomSmall}>Report Analysis As:</InputLabel>
              <div>
                <FormControl className={classes.formSelectStaff}>
                  <InputLabel shrink>Analyst</InputLabel>
                  <Select
                    className={classes.select}
                    defaultValue={{
                      label: this.props.analyst,
                      id: this.props.analyst
                    }}
                    options={this.props.bulkAnalysts.map((e) => ({
                      value: e.name,
                      label: e.name
                    }))}
                    onChange={(e) => this.props.setAnalyst(e ? e.value : e)}
                  />
                </FormControl>
              </div>
            </div>
          )}
        </div>
        {cocs && Object.keys(cocs).length === 0 ? (
          <div className={classes.marginTopSmall}>
            <LinearProgress color='secondary' />
          </div>
        ) : filteredCocs.length < 1 ? (
          <div className={classNames(classes.marginTopSmall, classes.noItems)}>No Chains of Custody to display.</div>
        ) : (
          <div className={classes.marginTopSmall}>
            {filteredCocs.map((job) =>
              cocs[job].sampleType === 'air' ? <AsbestosAirCocCard key={job} job={job} /> : <AsbestosBulkCocCard key={job} job={job} />
            )}
          </div>
        )}
      </div>
    )
  }
}

export default withStyles(styles)(connect(mapStateToProps, mapDispatchToProps)(AsbestosLab))
