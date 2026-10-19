import React, { lazy, Suspense } from 'react'

import { auth } from 'config/firebase'
import { APP_SETTINGS, UPDATE_DATA } from 'constants/modal-types'
import qs from 'qs'
import { connect } from 'react-redux'
import { Link, Route, Switch, withRouter } from 'react-router-dom'

import { withStyles } from '@material-ui/core/styles'
import classNames from 'classnames'
import { styles } from 'config/styles'
import moment from 'moment'

import AppBar from '@material-ui/core/AppBar'
import Avatar from '@material-ui/core/Avatar'
import Button from '@material-ui/core/Button'
import CircularProgress from '@material-ui/core/CircularProgress'
import CssBaseline from '@material-ui/core/CssBaseline'
import Divider from '@material-ui/core/Divider'
import Drawer from '@material-ui/core/Drawer'
import IconButton from '@material-ui/core/IconButton'
import InputBase from '@material-ui/core/InputBase'
import LinearProgress from '@material-ui/core/LinearProgress'
import List from '@material-ui/core/List'
import ListItem from '@material-ui/core/ListItem'
import ListItemIcon from '@material-ui/core/ListItemIcon'
import ListItemText from '@material-ui/core/ListItemText'
import Menu from '@material-ui/core/Menu'
import MenuItem from '@material-ui/core/MenuItem'
import Toolbar from '@material-ui/core/Toolbar'
import Typography from '@material-ui/core/Typography'

// Icons
import UpdateIcon from '@material-ui/icons/Cached'
import LabIcon from '@material-ui/icons/Colorize'
import StaffIcon from '@material-ui/icons/People'
import MyDetailsIcon from '@material-ui/icons/Person'
import SettingsIcon from '@material-ui/icons/Settings'
import NoticeboardIcon from '@material-ui/icons/SpeakerNotes'
import CocIcon from '@material-ui/icons/TableChart'
import UpdatesIcon from '@material-ui/icons/Update'

import ChevronLeftIcon from '@material-ui/icons/ChevronLeft'
import MenuIcon from '@material-ui/icons/Menu'
import SearchIcon from '@material-ui/icons/Search'

import AppSettings from './settings/AppSettings'
import UpdateData from './settings/UpdateData'

import store from 'store'

import { initConstants } from 'actions/const'
import { resetDisplay } from 'actions/display'
import { dateOf } from 'actions/helpers'
import { authoriseWFM, fetchWFMAuth, fetchWFMClients } from 'actions/jobs'
import { fetchMe, fetchStaff, onCatChange, onSearchChange, resetLocal } from 'actions/local'
import { resetModal, showModal } from 'actions/modal'

// Pages
const Noticeboard = lazy(() => import('./noticeboard/Noticeboard'))

const AsbestosLab = lazy(() => import('./asbestoslab/AsbestosLab'))

const Staff = lazy(() => import('./personnel/Staff'))

const MyDetails = lazy(() => import('./personnel/MyDetails'))

const K2SignInScreen = lazy(() => import('./K2SignInScreen'))

const mapStateToProps = (state) => {
  return {
    staff: state.local.staff,
    clients: state.jobs.wfmClients,
    me: state.local.me,
    latestVersion: state.const.appVersion,
    menuItems: state.const.menuItems,
    wfmAccessToken: state.local.wfmAccessToken,
    wfmRefreshToken: state.local.wfmRefreshToken,
    wfmAccessExpiry: state.local.wfmAccessExpiry,
    wfmAuthLoaded: state.local.wfmAuthLoaded
  }
}

const mapDispatchToProps = (dispatch) => {
  return {
    fetchMe: () => dispatch(fetchMe()),
    resetLocal: () => dispatch(resetLocal()),
    resetModal: () => dispatch(resetModal()),
    resetDisplay: () => dispatch(resetDisplay()),
    fetchWFMAuth: () => dispatch(fetchWFMAuth()),
    fetchWFMClients: (accessToken, refreshToken) => dispatch(fetchWFMClients(accessToken, refreshToken)),
    initConstants: () => dispatch(initConstants()),
    showModal: (modal) => dispatch(showModal(modal)),
    fetchStaff: () => dispatch(fetchStaff()),
    authoriseWFM: (params) => dispatch(authoriseWFM(params))
  }
}

const thisVersion = '1.3.3'

class MainScreen extends React.PureComponent {
  constructor(props) {
    super(props)
    this.state = {
      openDrawer: true,
      anchorEl: null,
      hidden: true
    }
  }

  UNSAFE_componentWillMount() {
    if (this.props.me && this.props.me.uid === undefined) this.props.fetchMe()
    if (this.props.menuItems === undefined) this.props.initConstants()
    if (this.props.staff && Object.keys(this.props.staff).length === 0) this.props.fetchStaff()
    this.props.fetchWFMAuth()
    this.checkWFMAuthorised()
    this.getWFMData()
    setTimeout(
      () =>
        this.setState({
          hidden: false
        }),
      2000
    )
  }

  getWFMData = () => {
    const accessTokenIsValid =
      this.props.wfmAuthLoaded &&
      this.props.wfmAccessToken &&
      this.props.wfmAccessExpiry &&
      moment().isBefore(moment(dateOf(this.props.wfmAccessExpiry)))

    if (accessTokenIsValid && this.props.wfmRefreshToken) {
      if (!this.props.clients || this.props.clients.length === 0) {
        this.props.fetchWFMClients(this.props.wfmAccessToken, this.props.wfmRefreshToken)
      }
    } else {
      console.log('token not here yet')
      setTimeout(this.getWFMData, 500)
    }
  }

  checkWFMAuthorised = () => {
    console.log('CHECK AUTH CALLED')
    if (this.props.wfmAuthLoaded) {
      if (this.props.wfmAccessToken && moment().isBefore(moment(dateOf(this.props.wfmAccessExpiry)))) {
        console.log(`Access Expires on ${moment(dateOf(this.props.wfmAccessExpiry)).format('lll')}`)
        // All good
      } else if (this.props.wfmRefreshToken) {
        this.props.authoriseWFM({
          refreshToken: this.props.wfmRefreshToken
        })
      } else {
        let code = qs.parse(this.props.location.search, {
          ignoreQueryPrefix: true
        }).code
        if (!code) {
          let path = `${process.env.REACT_APP_WFM_AUTH_ROOT}${process.env.REACT_APP_WFM_CLIENT_ID}&redirect_uri=${process.env.REACT_APP_WFM_REDIRECT_URI}&scope=workflowmax offline_access&state=${process.env.REACT_APP_WFM_STATE_KEY}`
          window.location.assign(path)
        } else {
          this.props.authoriseWFM({ code })
        }
      }
    } else {
      console.log('auth not here yet')
      setTimeout(this.checkWFMAuthorised, 500)
    }
  }

  handleLogOut = () => {
    auth.signOut().then(() => {
      this.props.resetDisplay()
      this.props.resetLocal()
      this.props.resetModal()
      this.props.history.push('/')
    })
  }

  handleGoogleMenuToggle = (event) => {
    this.setState({ anchorEl: event.currentTarget })
  }

  handleGoogleMenuClose = () => {
    this.setState({ anchorEl: null })
  }

  handleDrawerOpen = () => {
    this.setState({ openDrawer: true })
  }

  handleDrawerClose = () => {
    this.setState({ openDrawer: false })
  }

  render() {
    const { classes, latestVersion } = this.props
    const { anchorEl } = this.state

    const displayName = auth.currentUser ? auth.currentUser.displayName : ''
    const menuItems = this.props.menuItems || []

    // Edit navigation drawer here
    const drawer = (
      <Drawer
        variant='permanent'
        classes={{
          paper: classNames(classes.drawerPaper, classes.colorAccent, !this.state.openDrawer && classes.drawerPaperClose)
        }}
        open={this.state.openDrawer}
      >
        <div className={classes.toolbarIcon}>
          <IconButton onClick={this.handleDrawerClose} className={classes.colorAccent}>
            <ChevronLeftIcon />
          </IconButton>
        </div>
        <Divider />
        <List>
          {menuItems.includes('Noticeboard') && (
            <div>
              <ListItem button component={Link} to='/noticeboard'>
                <ListItemIcon>
                  <NoticeboardIcon className={classes.colorAccent} />
                </ListItemIcon>
                <ListItemText primary='Noticeboard' />
              </ListItem>

              <Divider />
            </div>
          )}

          {menuItems.includes('Staff') && (
            <ListItem button component={Link} to='/staff'>
              <ListItemIcon>
                <StaffIcon className={classes.colorAccent} />
              </ListItemIcon>
              <ListItemText primary='Staff' />
            </ListItem>
          )}

          {menuItems.includes('My Details') && (
            <div>
              <ListItem button component={Link} to='/mydetails'>
                <ListItemIcon>
                  <MyDetailsIcon className={classes.colorAccent} />
                </ListItemIcon>
                <ListItemText primary='My Details' />
              </ListItem>
              <Divider />
            </div>
          )}
          {menuItems.includes('Asbestos Lab') && (
            <div>
              <ListItem button component={Link} to='/asbestoslab'>
                <ListItemIcon>
                  <LabIcon className={classes.colorAccent} />
                </ListItemIcon>
                <ListItemText primary='Asbestos Lab' />
              </ListItem>

              <Divider />
            </div>
          )}

          {this.props.me.auth && this.props.me.auth['Admin'] && (
            <div>
              <Divider />
              <ListItem
                button
                onClick={() => {
                  this.props.showModal({
                    modalType: APP_SETTINGS
                  })
                }}
              >
                <ListItemIcon>
                  <SettingsIcon className={classes.colorAccent} />
                </ListItemIcon>
                <ListItemText primary='App Settings' />
              </ListItem>
              <ListItem
                button
                onClick={() => {
                  this.props.showModal({ modalType: UPDATE_DATA })
                }}
              >
                <ListItemIcon>
                  <UpdateIcon className={classes.colorAccent} />
                </ListItemIcon>
                <ListItemText primary='Update Data' />
              </ListItem>
            </div>
          )}
          <div className={classes.version}>{`v${thisVersion}`}</div>
          <div className={latestVersion == thisVersion ? classes.version : classes.versionOld}>
            {latestVersion == thisVersion
              ? `Your version is up to date.`
              : `You are using an old version of MyK2. Hold the shift key and press F5 to force your browser to use the latest version (v${latestVersion})`}
          </div>
        </List>
      </Drawer>
    )

    return (
      <React.Fragment>
        {this.state.hidden ? (
          <Suspense fallback={<CircularProgress className={classes.signInCircle} />}>
            <K2SignInScreen mode='loading' />
          </Suspense>
        ) : (
          <div>
            <CssBaseline />
            {this.props.me && this.props.me.key == process.env.REACT_APP_K2_STAFF_KEY ? (
              <div className={classes.root}>
                {this.props.location.pathname && !this.props.location.pathname.includes('/site/') && (
                  <AppBar position='absolute' className={classNames(classes.appBar, this.state.openDrawer && classes.appBarShift)}>
                    <Toolbar variant='dense' disableGutters={!this.state.openDrawer} className={classes.toolbar}>
                      <IconButton
                        color='inherit'
                        aria-label='openDrawer drawer'
                        onClick={this.handleDrawerOpen}
                        className={classNames(classes.menuButton, this.state.openDrawer && classes.menuButtonHidden)}
                      >
                        <MenuIcon />
                      </IconButton>
                      <Typography color='inherit' noWrap className={classes.pageTitle}>
                        <Switch>
                          <Route
                            exact
                            path='/'
                            render={() => (
                              <span>
                                <NoticeboardIcon /> Noticeboard
                              </span>
                            )}
                          />
                          <Route
                            path='/noticeboard'
                            render={() => (
                              <span>
                                <NoticeboardIcon /> Noticeboard
                              </span>
                            )}
                          />
                          <Route
                            path='/asbestoslab'
                            render={() => (
                              <span>
                                <CocIcon /> Asbestos Lab
                              </span>
                            )}
                          />
                          <Route
                            exact
                            path='/staff'
                            render={() => (
                              <span>
                                <StaffIcon /> Staff
                              </span>
                            )}
                          />
                          <Route
                            exact
                            path='/mydetails'
                            render={() => (
                              <span>
                                <MyDetailsIcon /> My Details
                              </span>
                            )}
                          />
                          <Route
                            path='/updates'
                            render={() => (
                              <span>
                                <UpdatesIcon /> Version Updates
                              </span>
                            )}
                          />
                        </Switch>
                      </Typography>
                      <Route
                        exact
                        path='/(|noticeboard|asbestoslab|staff)'
                        render={() => (
                          <div className={classes.search}>
                            <div className={classes.searchIcon}>
                              <SearchIcon />
                            </div>
                            <InputBase
                              value={this.props.search}
                              onChange={(e) => {
                                store.dispatch(onSearchChange(e.target.value))
                                if (e.target.value !== null) {
                                  store.dispatch(onCatChange(null))
                                }
                              }}
                              placeholder='Search…'
                              classes={{
                                root: classes.inputRoot,
                                input: classes.inputInput
                              }}
                            />
                          </div>
                        )}
                      />
                      <Button aria-owns={anchorEl ? 'google-menu' : null} aria-haspopup='true' onClick={this.handleGoogleMenuToggle}>
                        <Avatar alt={auth.currentUser.displayName} src={auth.currentUser.photoURL} className={classes.avatar} />
                      </Button>
                      <Menu id='google-menu' anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={this.handleGoogleMenuClose}>
                        <MenuItem onClick={this.handleLogOut}>Log Out {displayName}</MenuItem>
                      </Menu>
                    </Toolbar>
                  </AppBar>
                )}
                {drawer}
                <main className={classes.content}>
                  <AppSettings />
                  <UpdateData />
                  {/* All locations are matched to their components here */}
                  <Suspense
                    fallback={
                      <div className={classes.marginTopLarge}>
                        <LinearProgress color='secondary' />
                      </div>
                    }
                  >
                    <Switch>
                      <Route exact path='/staff' render={(props) => <Staff {...props} />} />
                      <Route exact path='/mydetails' render={(props) => <MyDetails {...props} />} key='mydetails' />
                      <Route exact path='/' render={(props) => <Noticeboard {...props} />} key='noticeboard' />
                      <Route exact path='/staff/details/:user' render={(props) => <MyDetails {...props} />} key='staffdetails' />
                      <Route path='/noticeboard' render={(props) => <Noticeboard {...props} />} />
                      <Route path='/asbestoslab' render={(props) => <AsbestosLab {...props} />} />
                    </Switch>
                  </Suspense>
                </main>
              </div>
            ) : (
              <Suspense fallback={<CircularProgress className={classes.signInCircle} />}>
                <K2SignInScreen mode='loginFailed' handleLogOut={this.handleLogOut} />
              </Suspense>
            )}
          </div>
        )}
      </React.Fragment>
    )
  }
}

export default withRouter(withStyles(styles)(connect(mapStateToProps, mapDispatchToProps)(MainScreen)))
